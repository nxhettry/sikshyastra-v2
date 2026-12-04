import type { FeeBillData, FeeLine, SchoolBrand, StudentPrint } from "../types";

/** Shape of one row in AccountingReceipt.receipts[].lineItems (accounting.service.ts toReceiptLineItems). */
export type ReceiptLineItem = {
  headKey: string;
  label: string;
  amount: number;
  lineType: "charge" | "discount";
};

/** Shape of one entry in the accounting `/students/:id/account` response's `receipts[]` array. */
export type AccountingReceiptRecord = {
  receiptNo: string;
  paymentDate: string;
  paymentMethod: string;
  openingBalance: number;
  totalCharges: number;
  totalDiscounts: number;
  totalPayable: number;
  amountPaid: number;
  closingBalance: number;
  lineItems: ReceiptLineItem[];
  notes?: string | null;
  isVoided?: boolean;
};

function toFeeLines(lineItems: ReceiptLineItem[]): FeeLine[] {
  return lineItems.map((item) =>
    item.lineType === "discount"
      ? { label: item.label, amount: 0, discount: item.amount }
      : { label: item.label, amount: item.amount }
  );
}

/**
 * Builds FeeBillData for an already-issued receipt. All monetary totals come
 * straight from the receipt row — never recompute balances here.
 */
export function mapReceiptToFeeBillData(params: {
  school: SchoolBrand;
  student: StudentPrint;
  receipt: AccountingReceiptRecord;
  issuedAt: string; // caller-formatted per school timezone/date format
}): FeeBillData {
  const { school, student, receipt, issuedAt } = params;
  return {
    school,
    student,
    documentMode: "receipt",
    referenceNo: receipt.receiptNo,
    issuedAt,
    paymentMethod: receipt.paymentMethod,
    lines: toFeeLines(receipt.lineItems),
    openingBalance: receipt.openingBalance,
    totalCharges: receipt.totalCharges,
    totalDiscounts: receipt.totalDiscounts,
    totalPayable: receipt.totalPayable,
    amountPaid: receipt.amountPaid,
    closingBalance: receipt.closingBalance,
    notes: receipt.notes ?? null,
    isVoided: receipt.isVoided ?? false,
  };
}

/** One unpaid period bucket, as derived from the account's authoritative `balance.buckets`. */
export type DemandBucket = {
  label: string;
  period: string;
  charges: number;
  discounts: number;
  paid: number;
  due: number;
};

/**
 * Builds FeeBillData for an outstanding-dues demand notice (not yet an
 * issued receipt). `advanceCredit` must come from the same account's
 * `balance.advanceCredit` — an unallocated advance payment is still real
 * money the student paid, so it is folded into `amountPaid` here (not just
 * netted out of the closing balance), otherwise the printed "Amount Paid"
 * would understate what was actually collected.
 */
export function mapDemandToFeeBillData(params: {
  school: SchoolBrand;
  student: StudentPrint;
  buckets: DemandBucket[];
  advanceCredit: number;
  issuedAt: string;
  referenceNo?: string | null;
  notes?: string | null;
}): FeeBillData {
  const { school, student, buckets, advanceCredit, issuedAt, referenceNo, notes } = params;
  const totalCharges = buckets.reduce((sum, b) => sum + b.charges, 0);
  const totalDiscounts = buckets.reduce((sum, b) => sum + b.discounts, 0);
  const allocatedPaid = buckets.reduce((sum, b) => sum + b.paid, 0);
  const amountPaid = allocatedPaid + advanceCredit;
  const totalPayable = totalCharges - totalDiscounts;
  return {
    school,
    student,
    documentMode: "demand",
    referenceNo: referenceNo ?? null,
    issuedAt,
    lines: buckets.map((b) => ({
      label: b.label,
      amount: b.charges,
      discount: b.discounts,
      period: b.period,
    })),
    openingBalance: 0,
    totalCharges,
    totalDiscounts,
    totalPayable,
    amountPaid,
    closingBalance: Math.max(0, totalPayable - amountPaid),
    notes: notes ?? "Please visit the school accounts office to settle the outstanding dues.",
  };
}
