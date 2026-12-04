/**
 * Single source of truth for AR (student-receivable) balance math.
 *
 * Every charge/discount belongs to a PERIOD BUCKET: "admission" (one-time
 * enrollment charges) or "YYYY-MM" (a recurring month). Every payment is
 * recorded as gross cash on the ledger AND split into AccountingPaymentAllocation
 * rows that attribute that cash to specific buckets. Cash that is paid but not
 * yet allocated to any bucket is "advance credit".
 *
 * The whole point of this module: derive ALL balances — per bucket, advance,
 * and the account aggregate — from one consistent computation, so the Student
 * Ledger, Monthly Invoices, Fee Bills and Collect Payment screens can never
 * disagree again.
 *
 * Reconciliation invariant (holds by construction):
 *   currentBalance = Σcharges − Σdiscounts − Σpayments
 *                  = Σ bucketDue − advanceCredit
 * because allocations partition payment cash across buckets + advance, and a
 * bucket is never allocated more than its net charge (so every bucketDue ≥ 0).
 */

/** Bucket key for one-time admission/enrollment charges. */
export const ADMISSION_PERIOD = "admission";

/**
 * Bucket key for a lump-sum opening balance migrated in via the bulk
 * direct-admission import (see accounting.bulk-admission.service.ts), for a
 * student who was already enrolled elsewhere before joining this system.
 * Sorted right after ADMISSION_PERIOD and before monthly "YYYY-MM" buckets —
 * chronologically it belongs at enrollment, not "this month".
 */
export const OPENING_BALANCE_PERIOD = "opening_balance";

export const roundCurrency = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export interface LedgerBucket {
  /** "admission" | "YYYY-MM" */
  period: string;
  charges: number;
  discounts: number;
  /** Cash allocated to this bucket (= Σ allocation rows for the period). */
  paid: number;
  /** max(0, charges − discounts − paid). Never negative. */
  due: number;
}

export interface LedgerBalance {
  /** Buckets sorted: "admission" first, then months ascending. */
  buckets: LedgerBucket[];
  bucketMap: Map<string, LedgerBucket>;
  /** Σ payments − Σ allocations. Cash on the account not tied to a bucket. */
  advanceCredit: number;
  /** Σcharges − Σdiscounts − Σpayments. The net receivable. */
  currentBalance: number;
  totalCharges: number;
  totalDiscounts: number;
  /** Cash held: Σ payment entries − Σ refund entries. */
  totalPaid: number;
  /** Σ allocation rows across all buckets. */
  totalAllocated: number;
}

export interface BalanceLedgerEntry {
  entryType: string; // "charge" | "discount" | "payment" | "refund" | ...
  amount: number;
  period?: string | null;
  metadata?: unknown;
}

export interface BalanceAllocation {
  period: string;
  amount: number;
}

/**
 * Resolves the bucket a charge/discount entry belongs to. Prefers the explicit
 * `period` column; falls back to legacy `metadata.billingMonth`; finally treats
 * anything untagged as an admission-time charge. After the reconcile/backfill
 * script runs, every charge/discount has `period` set and the fallbacks are
 * never exercised — they only protect reads taken mid-migration.
 */
export const resolveEntryPeriod = (entry: BalanceLedgerEntry): string => {
  if (entry.period) return entry.period;
  const meta = entry.metadata as Record<string, unknown> | null | undefined;
  const billingMonth = meta?.billingMonth;
  if (typeof billingMonth === "string" && billingMonth) return billingMonth;
  return ADMISSION_PERIOD;
};

/**
 * True for a void-reversal entry (`metadata.void`), or an original entry that
 * has since been voided (`metadata.voided`) — see voidCollection in
 * accounting.service.ts. `deriveLedgerBalance` nets these against each other
 * on purpose (so history stays visible), but anything that treats raw ledger
 * entries as *available cash to (re)allocate* — autoConsumeAdvance,
 * reconcile.ts's FIFO rebuild — must exclude both sides of a void pair
 * entirely, since together their net contribution is zero and naively
 * abs()-ing a negative reversal would double-count it as new cash.
 */
export const isVoidRelatedEntry = (entry: { metadata?: unknown }): boolean => {
  const meta = entry.metadata as Record<string, unknown> | null | undefined;
  return Boolean(meta?.void) || Boolean(meta?.voided);
};

/**
 * Sort key: admission first, then opening balance, then months ascending
 * (lexical works for YYYY-MM).
 */
export const comparePeriods = (a: string, b: string): number => {
  if (a === b) return 0;
  const rank = (p: string) =>
    p === ADMISSION_PERIOD ? 0 : p === OPENING_BALANCE_PERIOD ? 1 : 2;
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  return a < b ? -1 : 1;
};

/**
 * Derives the full balance picture for ONE admission from its ledger entries
 * and payment-allocation rows. Pure — no DB access — so it can be unit-tested
 * and reused by every read endpoint.
 */
export const deriveLedgerBalance = (params: {
  entries: BalanceLedgerEntry[];
  allocations: BalanceAllocation[];
}): LedgerBalance => {
  const { entries, allocations } = params;

  const bucketMap = new Map<string, LedgerBucket>();
  const ensureBucket = (period: string): LedgerBucket => {
    let bucket = bucketMap.get(period);
    if (!bucket) {
      bucket = { period, charges: 0, discounts: 0, paid: 0, due: 0 };
      bucketMap.set(period, bucket);
    }
    return bucket;
  };

  let totalCharges = 0;
  let totalDiscounts = 0;
  let totalPaid = 0;

  for (const entry of entries) {
    // Void reversal of a discount/payment entry (see voidCollection in
    // accounting.service.ts): the reversed magnitude subtracts instead of
    // adding. Never set on any pre-existing entry, so this changes nothing
    // for data written before the void feature existed.
    const isVoid = Boolean((entry.metadata as Record<string, unknown> | null | undefined)?.void);
    const sign = isVoid ? -1 : 1;

    if (entry.entryType === "charge") {
      const bucket = ensureBucket(resolveEntryPeriod(entry));
      // Charge entries are already signed (a void reversal is posted as a
      // plain negative charge), so no abs()/sign flip needed here.
      const amt = roundCurrency(entry.amount);
      bucket.charges = roundCurrency(bucket.charges + amt);
      totalCharges = roundCurrency(totalCharges + amt);
    } else if (entry.entryType === "discount") {
      const bucket = ensureBucket(resolveEntryPeriod(entry));
      // Discount entries are stored as negative amounts in some paths and
      // positive in others; normalise to a positive reduction, then apply
      // sign only for an explicit void reversal.
      const amt = roundCurrency(Math.abs(entry.amount)) * sign;
      bucket.discounts = roundCurrency(bucket.discounts + amt);
      totalDiscounts = roundCurrency(totalDiscounts + amt);
    } else if (entry.entryType === "payment") {
      totalPaid = roundCurrency(totalPaid + Math.abs(entry.amount) * sign);
    } else if (entry.entryType === "refund") {
      // Advance credit paid back to the student: cash no longer held.
      totalPaid = roundCurrency(totalPaid - Math.abs(entry.amount) * sign);
    }
  }

  let totalAllocated = 0;
  for (const alloc of allocations) {
    const amt = roundCurrency(alloc.amount);
    // Zero is skipped as a no-op; negative allocations are void reversals of
    // a specific prior allocation row (see voidCollection) and must still
    // reduce the bucket's paid total.
    if (amt === 0) continue;
    const bucket = ensureBucket(alloc.period);
    bucket.paid = roundCurrency(bucket.paid + amt);
    totalAllocated = roundCurrency(totalAllocated + amt);
  }

  for (const bucket of bucketMap.values()) {
    bucket.due = Math.max(
      0,
      roundCurrency(bucket.charges - bucket.discounts - bucket.paid),
    );
  }

  const buckets = [...bucketMap.values()].sort((a, b) =>
    comparePeriods(a.period, b.period),
  );

  const advanceCredit = Math.max(0, roundCurrency(totalPaid - totalAllocated));
  const currentBalance = roundCurrency(
    totalCharges - totalDiscounts - totalPaid,
  );

  return {
    buckets,
    bucketMap,
    advanceCredit,
    currentBalance,
    totalCharges,
    totalDiscounts,
    totalPaid,
    totalAllocated,
  };
};

/**
 * Plans how an incoming payment should be split across buckets. Pure helper
 * used by both the live collection path and the reconcile script.
 *
 * `target`:
 *   - a specific period ("admission" | "YYYY-MM"): fill that bucket first,
 *     then (if anything remains) cascade to the remaining oldest-unpaid
 *     buckets, then to advance.
 *   - "auto": fill oldest-unpaid buckets first (admission, then earliest
 *     months), then advance.
 *
 * Returns the allocation rows to create. Their sum is always ≤ `amount`; any
 * remainder is the caller's advance credit (amount − Σ planned).
 */
export const planAllocations = (params: {
  amount: number;
  buckets: LedgerBucket[];
  target?: string | "auto";
}): { allocations: BalanceAllocation[]; advance: number } => {
  const target = params.target ?? "auto";
  let remaining = roundCurrency(params.amount);
  const allocations: BalanceAllocation[] = [];

  if (remaining <= 0) return { allocations, advance: 0 };

  // Buckets with outstanding due, oldest first.
  const unpaid = params.buckets
    .filter((b) => b.due > 0)
    .sort((a, b) => comparePeriods(a.period, b.period));

  const applyTo = (period: string, due: number) => {
    if (remaining <= 0 || due <= 0) return;
    const take = roundCurrency(Math.min(remaining, due));
    if (take <= 0) return;
    allocations.push({ period, amount: take });
    remaining = roundCurrency(remaining - take);
  };

  if (target !== "auto") {
    const targeted = unpaid.find((b) => b.period === target);
    if (targeted) applyTo(targeted.period, targeted.due);
    // Cascade the rest to remaining oldest-unpaid buckets.
    for (const bucket of unpaid) {
      if (bucket.period === target) continue;
      applyTo(bucket.period, bucket.due);
    }
  } else {
    for (const bucket of unpaid) {
      applyTo(bucket.period, bucket.due);
    }
  }

  return { allocations, advance: Math.max(0, remaining) };
};
