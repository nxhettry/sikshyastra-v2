/**
 * Single source of truth for AP (vendor-payable) bill-level balance math.
 * Mirrors accounting/ledger-balance.ts on the payable side: every CREDIT-mode
 * bill (a PurchaseBill or ExpenseEntry) is a "bucket", and every payVendor
 * payment is split into VendorPaymentAllocation rows that attribute cash to
 * specific bills. Cash paid but not attributed to any bill (because none was
 * open, or because it overshot every open bill) is "advance credit" to the
 * vendor.
 *
 * Kept feature-local (not imported from accounting/ledger-balance.ts) since
 * this codebase keeps backend features decoupled from one another.
 */

export type VendorBillType = "PURCHASE_BILL" | "EXPENSE_ENTRY";

export const roundCurrency = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export interface VendorBillBucket {
  billType: VendorBillType;
  billId: string;
  /** billNumber (PurchaseBill) or entryNumber (ExpenseEntry). */
  label: string;
  date: Date;
  total: number;
  paid: number;
  /** max(0, total − paid). Never negative. */
  due: number;
  status: "UNPAID" | "PARTIAL" | "PAID";
}

export interface VendorBalance {
  /** Bills sorted oldest-first by date. */
  bills: VendorBillBucket[];
  /** Cash paid to the vendor that isn't attributed to any specific bill. */
  advanceCredit: number;
  /** Σ bill.due across all bills. */
  totalDue: number;
  totalBilled: number;
  totalPaid: number;
}

export interface VendorBillLike {
  billType: VendorBillType;
  billId: string;
  label: string;
  date: Date;
  total: number;
}

export interface VendorAllocationLike {
  billType: VendorBillType | "ADVANCE";
  billId: string | null;
  amount: number;
}

const billKey = (billType: VendorBillType, billId: string) => `${billType}:${billId}`;

/**
 * Derives the full AP balance picture for one vendor from its CREDIT-mode
 * bills and payment-allocation rows. Pure — no DB access — so it can be
 * unit-tested and reused by every read endpoint.
 */
export const deriveVendorBalance = (params: {
  bills: VendorBillLike[];
  allocations: VendorAllocationLike[];
}): VendorBalance => {
  const { bills, allocations } = params;

  const bucketByKey = new Map<string, VendorBillBucket>();
  for (const bill of bills) {
    bucketByKey.set(billKey(bill.billType, bill.billId), {
      billType: bill.billType,
      billId: bill.billId,
      label: bill.label,
      date: bill.date,
      total: roundCurrency(bill.total),
      paid: 0,
      due: 0,
      status: "UNPAID",
    });
  }

  let totalPaid = 0;
  let advanceCredit = 0;
  for (const alloc of allocations) {
    const amt = roundCurrency(alloc.amount);
    if (amt <= 0) continue;
    totalPaid = roundCurrency(totalPaid + amt);
    if (alloc.billType === "ADVANCE" || !alloc.billId) {
      advanceCredit = roundCurrency(advanceCredit + amt);
      continue;
    }
    const bucket = bucketByKey.get(billKey(alloc.billType, alloc.billId));
    if (!bucket) {
      // Allocation references a bill outside the queried set (e.g. a CASH
      // bill was never included) — treat as advance rather than dropping it.
      advanceCredit = roundCurrency(advanceCredit + amt);
      continue;
    }
    bucket.paid = roundCurrency(bucket.paid + amt);
  }

  let totalBilled = 0;
  let totalDue = 0;
  for (const bucket of bucketByKey.values()) {
    bucket.due = Math.max(0, roundCurrency(bucket.total - bucket.paid));
    bucket.status = bucket.due <= 0 ? "PAID" : bucket.paid > 0 ? "PARTIAL" : "UNPAID";
    totalBilled = roundCurrency(totalBilled + bucket.total);
    totalDue = roundCurrency(totalDue + bucket.due);
  }

  const sortedBills = [...bucketByKey.values()].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  );

  return { bills: sortedBills, advanceCredit, totalDue, totalBilled, totalPaid };
};

/**
 * Plans how an outgoing vendor payment should be split across bills. Pure
 * helper, same shape as accounting/ledger-balance.ts's planAllocations.
 *
 * `target`: a specific (billType, billId) to fill first, then cascade to the
 * vendor's other oldest-unpaid bills; or "auto" to fill oldest-unpaid first.
 * Any amount left over after every open bill is settled becomes advance
 * credit — the caller should record it as an ADVANCE allocation row.
 */
export const planVendorAllocations = (params: {
  amount: number;
  bills: VendorBillBucket[];
  target?: { billType: VendorBillType; billId: string } | "auto";
}): { allocations: { billType: VendorBillType; billId: string; amount: number }[]; advance: number } => {
  const target = params.target ?? "auto";
  let remaining = roundCurrency(params.amount);
  const allocations: { billType: VendorBillType; billId: string; amount: number }[] = [];

  if (remaining <= 0) return { allocations, advance: 0 };

  const unpaid = params.bills
    .filter((b) => b.due > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const applyTo = (bill: VendorBillBucket) => {
    if (remaining <= 0 || bill.due <= 0) return;
    const take = roundCurrency(Math.min(remaining, bill.due));
    if (take <= 0) return;
    allocations.push({ billType: bill.billType, billId: bill.billId, amount: take });
    remaining = roundCurrency(remaining - take);
  };

  if (target !== "auto") {
    const targeted = unpaid.find(
      (b) => b.billType === target.billType && b.billId === target.billId,
    );
    if (targeted) applyTo(targeted);
    for (const bill of unpaid) {
      if (bill.billType === target.billType && bill.billId === target.billId) continue;
      applyTo(bill);
    }
  } else {
    for (const bill of unpaid) applyTo(bill);
  }

  return { allocations, advance: Math.max(0, remaining) };
};
