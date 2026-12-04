import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveLedgerBalance } from "./ledger-balance";
import { planAwardForAdmission, previewAward } from "./scholarship-ledger.service";
import type { CalcAward } from "./scholarship-calculator";

const admission = { id: "adm", admissionDate: new Date("2026-04-01") };

const charge = (period: string, amount: number) => ({
  entryType: "charge",
  headKey: "tuition",
  description: "Tuition",
  amount,
  period,
  metadata: { coverageEnd: period },
});

// April and May billed at 2000; April fully paid, May paid 500.
const entries = [charge("2026-04", 2000), charge("2026-05", 2000), { entryType: "payment", amount: 2500 }];
const allocations = [
  { period: "2026-04", amount: 2000 },
  { period: "2026-05", amount: 500 },
];

const award: CalcAward = {
  id: "award",
  durationType: "FULL_PROGRAM",
  validFrom: new Date("2026-04-01"),
  validUntil: null,
  oneTimePeriod: null,
  appliedAmount: 0,
  scheme: { name: "Merit", discountType: "PERCENTAGE", discountValue: 100, targetHeads: ["tuition"] },
};

test("retroactive discounts on a paid bill release its cash for a credit note", () => {
  const items = planAwardForAdmission(admission, entries, allocations, award);
  assert.deepEqual(
    items.map((i) => [i.period, i.total, i.released]),
    [
      ["2026-04", 2000, 2000],
      ["2026-05", 2000, 500],
    ],
  );
});

test("unpaid-only skips paid bills and caps partly paid ones at what is owed", () => {
  const items = planAwardForAdmission(admission, entries, allocations, award, { unpaidOnly: true });
  assert.deepEqual(
    items.map((i) => [i.period, i.total, i.released]),
    [["2026-05", 1500, 0]],
  );
});

test("a refund takes cash off the account and out of advance credit", () => {
  const balance = deriveLedgerBalance({
    entries: [charge("2026-04", 1000), { entryType: "payment", amount: 1500 }, { entryType: "refund", amount: 300 }],
    allocations: [{ period: "2026-04", amount: 1000 }],
  });
  assert.equal(balance.totalPaid, 1200);
  assert.equal(balance.advanceCredit, 200);
  assert.equal(balance.currentBalance, -200);
});

test("a one-time amount is shared across the student's admissions, not given to each", async () => {
  const bulk = (amount: number) => ({ entryType: "charge", headKey: "tuition", description: "Tuition", amount, period: "admission" });
  const ledgers: Record<string, any[]> = { old: [bulk(3000)], new: [bulk(3000)] };
  const db = {
    accountingAdmission: {
      findMany: async () => [
        { id: "old", admissionDate: new Date("2025-04-01") },
        { id: "new", admissionDate: new Date("2026-04-01") },
      ],
    },
    accountingLedgerEntry: { findMany: async ({ where }: any) => ledgers[where.admissionId] },
    accountingPaymentAllocation: { findMany: async () => [] },
  };
  const flat: CalcAward = {
    ...award,
    durationType: "ONE_TIME",
    oneTimePeriod: "admission",
    scheme: { ...award.scheme, discountType: "FLAT_AMOUNT", discountValue: 5000 },
  };
  const { items, total } = await previewAward(db, "student", flat);
  assert.deepEqual(items.map((i) => [i.admissionId, i.total]), [["old", 3000], ["new", 2000]]);
  assert.equal(total, 5000);
});

test("a year credit pays the outstanding balance first, then carried arrears, then its own heads", () => {
  const credit: CalcAward = {
    ...award,
    durationType: "ONE_TIME",
    oneTimePeriod: "admission",
    scheme: { ...award.scheme, discountType: "FLAT_AMOUNT", discountValue: 30000 },
  };
  const ledger = [
    { entryType: "charge", headKey: "opening_balance", description: "Opening balance", amount: 25000, period: "opening_balance" },
    { entryType: "charge", headKey: "tuition", description: "Tuition", amount: 10000, period: "admission" },
    { entryType: "charge", headKey: "opening_arrears", description: "Arrears", amount: 3000, period: "admission" },
    { entryType: "payment", amount: 5000 },
  ];
  const paid = [{ period: "opening_balance", amount: 5000 }];
  const items = planAwardForAdmission(admission, ledger, paid, credit, { unpaidOnly: true, outstanding: true });
  assert.deepEqual(
    items.map((i) => [i.period, i.lines.map((l) => [l.headKey, l.amount])]),
    [
      ["opening_balance", [["opening_balance", 20000]]],
      ["admission", [["opening_arrears", 3000], ["tuition", 7000]]],
    ],
  );
});

test("without the outstanding option, outstanding balances are never discounted", () => {
  const credit: CalcAward = {
    ...award,
    durationType: "ONE_TIME",
    oneTimePeriod: "admission",
    scheme: { ...award.scheme, discountType: "FLAT_AMOUNT", discountValue: 30000 },
  };
  const ledger = [
    { entryType: "charge", headKey: "opening_balance", description: "Opening balance", amount: 25000, period: "opening_balance" },
    { entryType: "charge", headKey: "opening_arrears", description: "Arrears", amount: 3000, period: "admission" },
  ];
  assert.deepEqual(planAwardForAdmission(admission, ledger, [], credit, { unpaidOnly: true }), []);
});
