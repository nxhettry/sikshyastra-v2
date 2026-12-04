/**
 * Property test for the AR balance derivation. No external test framework —
 * run with:  npx ts-node scripts/test-ledger-balance.ts
 *
 * Asserts, over many random ledgers, the reconciliation invariant:
 *   currentBalance === Σ bucketDue − advanceCredit
 * and that every bucketDue ≥ 0 and advanceCredit ≥ 0, including when payments
 * are allocated FIFO via planAllocations (simulating the live + reconcile flow).
 */
import assert from "node:assert";
import {
  ADMISSION_PERIOD,
  deriveLedgerBalance,
  planAllocations,
  roundCurrency,
  type BalanceAllocation,
  type BalanceLedgerEntry,
  type LedgerBucket,
} from "../src/features/accounting/ledger-balance";

const rand = (n: number) => Math.floor(Math.random() * n);
const randAmount = () => roundCurrency(rand(5000) + rand(100) / 100);

const periodsPool = [
  ADMISSION_PERIOD,
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
];

let failures = 0;
const check = (label: string, cond: boolean) => {
  if (!cond) {
    failures += 1;
    console.error(`  ✗ ${label}`);
  }
};

const CASES = 2000;
for (let i = 0; i < CASES; i++) {
  const entries: BalanceLedgerEntry[] = [];
  const allocations: BalanceAllocation[] = [];

  // Random charges + discounts across a random subset of buckets.
  const nCharges = rand(8);
  for (let c = 0; c < nCharges; c++) {
    const period = periodsPool[rand(periodsPool.length)];
    entries.push({ entryType: "charge", amount: randAmount(), period });
    if (rand(3) === 0) {
      // occasional discount, capped so net charge stays ≥ 0
      const lastCharge = entries[entries.length - 1].amount;
      entries.push({
        entryType: "discount",
        amount: roundCurrency(Math.min(randAmount(), lastCharge)),
        period,
      });
    }
  }

  // Random payments, each allocated FIFO against the *current* bucket state
  // (mirrors recordCollection + reconcile).
  const nPayments = rand(6);
  for (let p = 0; p < nPayments; p++) {
    const partial = deriveLedgerBalance({ entries, allocations });
    const buckets: LedgerBucket[] = partial.buckets;
    const payAmount = randAmount();
    entries.push({ entryType: "payment", amount: payAmount });
    const target = rand(2) === 0 ? "auto" : periodsPool[rand(periodsPool.length)];
    const { allocations: planned } = planAllocations({
      amount: payAmount,
      buckets,
      target,
    });
    for (const a of planned) allocations.push(a);
  }

  const bal = deriveLedgerBalance({ entries, allocations });
  const sumDue = roundCurrency(bal.buckets.reduce((s, b) => s + b.due, 0));

  check(
    `case ${i}: invariant currentBalance === ΣbucketDue − advance`,
    Math.abs(roundCurrency(sumDue - bal.advanceCredit) - bal.currentBalance) <
      0.01,
  );
  check(`case ${i}: advanceCredit ≥ 0`, bal.advanceCredit >= -0.001);
  check(
    `case ${i}: every bucketDue ≥ 0`,
    bal.buckets.every((b) => b.due >= -0.001),
  );
  check(
    `case ${i}: Σallocations ≤ Σpayments`,
    bal.totalAllocated <= roundCurrency(bal.totalPaid + 0.001),
  );
}

// A couple of explicit scenarios -------------------------------------------
{
  // ₹5000 paid, only admission (3000) + 2026-01 (1000) owed → 1000 advance.
  const entries: BalanceLedgerEntry[] = [
    { entryType: "charge", amount: 3000, period: ADMISSION_PERIOD },
    { entryType: "charge", amount: 1000, period: "2026-01" },
    { entryType: "payment", amount: 5000 },
  ];
  const partial = deriveLedgerBalance({ entries: entries.slice(0, 2), allocations: [] });
  const { allocations, advance } = planAllocations({
    amount: 5000,
    buckets: partial.buckets,
    target: "auto",
  });
  const bal = deriveLedgerBalance({ entries, allocations });
  assert.strictEqual(advance, 1000, "expected 1000 advance");
  assert.strictEqual(bal.advanceCredit, 1000, "advance credit should be 1000");
  assert.strictEqual(bal.currentBalance, -1000, "currentBalance should be -1000 (credit)");
  assert.strictEqual(bal.bucketMap.get(ADMISSION_PERIOD)!.due, 0);
  assert.strictEqual(bal.bucketMap.get("2026-01")!.due, 0);
  console.log("  ✓ overpayment scenario → 1000 advance, all buckets cleared");
}

{
  // Charge 1000, discount 200, paid 800 → fully settled. Void the whole
  // collection (charge + discount + payment reversals) and confirm it nets
  // back to exactly zero, as if the collection never happened.
  const period = "2026-06";
  const entries: BalanceLedgerEntry[] = [
    { entryType: "charge", amount: 1000, period },
    { entryType: "discount", amount: 200, period },
    { entryType: "payment", amount: 800 },
  ];
  const before = deriveLedgerBalance({ entries: entries.slice(0, 2), allocations: [] });
  const { allocations } = planAllocations({
    amount: 800,
    buckets: before.buckets,
    target: "auto",
  });
  const settled = deriveLedgerBalance({ entries, allocations });
  assert.strictEqual(settled.bucketMap.get(period)!.due, 0, "bucket should be settled");

  const voidedEntries: BalanceLedgerEntry[] = [
    ...entries,
    { entryType: "charge", amount: -1000, period },
    { entryType: "discount", amount: -200, period, metadata: { void: true } },
    { entryType: "payment", amount: -800, metadata: { void: true } },
  ];
  const voidedAllocations: BalanceAllocation[] = [
    ...allocations,
    ...allocations.map((a) => ({ period: a.period, amount: -a.amount })),
  ];
  const voided = deriveLedgerBalance({ entries: voidedEntries, allocations: voidedAllocations });
  assert.strictEqual(voided.totalCharges, 0, "totalCharges should net to 0 after void");
  assert.strictEqual(voided.totalDiscounts, 0, "totalDiscounts should net to 0 after void");
  assert.strictEqual(voided.totalPaid, 0, "totalPaid should net to 0 after void");
  assert.strictEqual(voided.currentBalance, 0, "currentBalance should net to 0 after void");
  assert.strictEqual(voided.bucketMap.get(period)!.due, 0, "bucket due should be 0 after void");
  console.log("  ✓ void reversal nets a fully-settled collection back to zero");
}

if (failures > 0) {
  console.error(`\n❌ ${failures} property check(s) failed across ${CASES} cases.`);
  process.exit(1);
} else {
  console.log(`\n✅ All invariants held across ${CASES} random cases + scenarios.`);
}
