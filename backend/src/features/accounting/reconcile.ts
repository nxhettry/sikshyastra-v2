/**
 * One-time (and re-runnable) reconciliation + backfill for the period-bucket /
 * allocation model.
 *
 * For every admission it:
 *   1. Stamps each charge/discount ledger entry with a `period` bucket:
 *        - metadata.billingMonth present            → that "YYYY-MM"
 *        - admission-event entry (headKey "admission" or entryDate == admission
 *          date)                                     → "admission"
 *        - otherwise (bulk/ad-hoc charge)            → month of entryDate
 *   2. Rebuilds AccountingPaymentAllocation rows by walking payments oldest-
 *      first and allocating FIFO across oldest-unpaid buckets (leftover stays
 *      as advance credit).
 *   3. Recomputes AccountingAdmission aggregates from the ledger.
 *   4. Verifies the reconciliation invariant and reports old→new balance diffs.
 *
 * Idempotent: existing allocation rows for an admission are cleared and
 * rebuilt, and period stamping is deterministic, so it can be run repeatedly.
 *
 * Pass `{ dryRun: true }` to compute + report without writing anything.
 */

import {
  accountingPrisma,
  accountingAdmissionRepo,
} from "./accounting.repo";
import {
  ADMISSION_PERIOD,
  OPENING_BALANCE_PERIOD,
  deriveLedgerBalance,
  isVoidRelatedEntry,
  planAllocations,
  roundCurrency,
  type BalanceAllocation,
  type LedgerBucket,
} from "./ledger-balance";

const monthOf = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const sameCalendarDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Resolves the period bucket for a historical charge/discount entry. */
const resolveChargePeriod = (entry: any, admissionDate: Date): string => {
  const meta = entry.metadata as Record<string, unknown> | null;
  const billingMonth = meta?.billingMonth;
  if (typeof billingMonth === "string" && billingMonth) return billingMonth;
  // Migrated opening-balance charges (bulk direct-admission import) land on
  // the same calendar day as the admission itself, so without this check
  // the sameCalendarDay() fallback below would misclassify them back into
  // the "admission" bucket on every reconcile run.
  if (entry.headKey === "opening_balance") return OPENING_BALANCE_PERIOD;
  if (entry.headKey === "admission") return ADMISSION_PERIOD;
  const entryDate = new Date(entry.entryDate);
  if (sameCalendarDay(entryDate, new Date(admissionDate))) {
    return ADMISSION_PERIOD;
  }
  return monthOf(entryDate);
};

export interface ReconcileRow {
  admissionId: string;
  admissionNo: string;
  oldBalance: number;
  newBalance: number;
  diff: number;
  advanceCredit: number;
  buckets: number;
  invariantHolds: boolean;
}

export interface ReconcileReport {
  dryRun: boolean;
  totalAdmissions: number;
  changedBalances: number;
  invariantFailures: number;
  rows: ReconcileRow[];
}

export const reconcileBilling = async (
  opts: { dryRun?: boolean } = {},
): Promise<ReconcileReport> => {
  const dryRun = opts.dryRun ?? false;

  const admissions = await accountingAdmissionRepo.findMany({
    orderBy: [{ admissionNo: "asc" }],
  });

  const rows: ReconcileRow[] = [];
  let changedBalances = 0;
  let invariantFailures = 0;

  for (const admission of admissions) {
    const entries = await accountingPrisma.accountingLedgerEntry.findMany({
      where: { admissionId: admission.id },
      orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
    });

    // --- 1. Period assignment for charge/discount entries ---------------------
    const periodByEntryId = new Map<string, string>();
    const working = new Map<
      string,
      { charges: number; discounts: number; allocated: number }
    >();
    const ensure = (p: string) => {
      let b = working.get(p);
      if (!b) {
        b = { charges: 0, discounts: 0, allocated: 0 };
        working.set(p, b);
      }
      return b;
    };

    // Void reversals and the originals they cancel are excluded from this
    // FIFO-rebuild simulation entirely — both aggregation loops below use
    // Math.abs(), which would treat a negative reversal as *more* cash/
    // discount instead of canceling the original. Their net contribution is
    // zero anyway, so dropping both sides is equivalent and avoids the sign
    // bug. (deriveLedgerBalance in step 3 is void-aware and stays unfiltered.)
    const reconcilableEntries = entries.filter((e: any) => !isVoidRelatedEntry(e));

    for (const entry of reconcilableEntries) {
      if (entry.entryType === "charge") {
        const period = resolveChargePeriod(entry, admission.admissionDate);
        periodByEntryId.set(entry.id, period);
        ensure(period).charges = roundCurrency(
          ensure(period).charges + roundCurrency(entry.amount),
        );
      } else if (entry.entryType === "discount") {
        const period = resolveChargePeriod(entry, admission.admissionDate);
        periodByEntryId.set(entry.id, period);
        ensure(period).discounts = roundCurrency(
          ensure(period).discounts + roundCurrency(Math.abs(entry.amount)),
        );
      }
    }

    // --- 2. Rebuild allocations FIFO across oldest-unpaid buckets -------------
    const payments = reconcilableEntries
      .filter((e: any) => e.entryType === "payment")
      .sort((a: any, b: any) => {
        const da = new Date(a.entryDate).getTime();
        const db = new Date(b.entryDate).getTime();
        if (da !== db) return da - db;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });

    const allocationRows: BalanceAllocation[] = [];
    const allocationCreate: Array<{
      paymentEntryId: string;
      period: string;
      amount: number;
    }> = [];

    // Refunded cash was paid back out of advance: take it off the newest
    // payments so the rebuild never allocates money the school no longer holds.
    const allocatable = new Map<string, number>(payments.map((p: any) => [p.id, Math.abs(p.amount)]));
    let refunded = roundCurrency(
      reconcilableEntries
        .filter((e: any) => e.entryType === "refund")
        .reduce((s: number, e: any) => s + Math.abs(e.amount), 0),
    );
    for (const payment of [...payments].reverse()) {
      if (refunded <= 0) break;
      const take = Math.min(refunded, allocatable.get(payment.id) ?? 0);
      allocatable.set(payment.id, roundCurrency((allocatable.get(payment.id) ?? 0) - take));
      refunded = roundCurrency(refunded - take);
    }

    for (const payment of payments) {
      const buckets: LedgerBucket[] = [...working.entries()].map(
        ([period, b]) => ({
          period,
          charges: b.charges,
          discounts: b.discounts,
          paid: b.allocated,
          due: Math.max(0, roundCurrency(b.charges - b.discounts - b.allocated)),
        }),
      );

      const { allocations } = planAllocations({
        amount: allocatable.get(payment.id) ?? 0,
        buckets,
        target: "auto",
      });

      for (const alloc of allocations) {
        ensure(alloc.period).allocated = roundCurrency(
          ensure(alloc.period).allocated + alloc.amount,
        );
        allocationRows.push(alloc);
        allocationCreate.push({
          paymentEntryId: payment.id,
          period: alloc.period,
          amount: alloc.amount,
        });
      }
    }

    // --- 3. Derive the authoritative balance from the new model --------------
    const derived = deriveLedgerBalance({
      entries: entries.map((e: any) => ({
        entryType: e.entryType,
        amount: e.amount,
        period: periodByEntryId.get(e.id) ?? null,
        metadata: e.metadata,
      })),
      allocations: allocationRows,
    });

    // Invariant: currentBalance === Σ bucketDue − advanceCredit.
    const sumDue = derived.buckets.reduce((s, b) => s + b.due, 0);
    const invariantHolds =
      Math.abs(
        roundCurrency(sumDue - derived.advanceCredit) - derived.currentBalance,
      ) < 0.01;
    if (!invariantHolds) invariantFailures += 1;

    const oldBalance = roundCurrency(admission.currentBalance);
    const newBalance = derived.currentBalance;
    const diff = roundCurrency(newBalance - oldBalance);
    if (Math.abs(diff) >= 0.01) changedBalances += 1;

    rows.push({
      admissionId: admission.id,
      admissionNo: admission.admissionNo,
      oldBalance,
      newBalance,
      diff,
      advanceCredit: derived.advanceCredit,
      buckets: derived.buckets.length,
      invariantHolds,
    });

    // --- 4. Persist (unless dry-run) -----------------------------------------
    if (!dryRun) {
      await accountingPrisma.$transaction(async (tx: any) => {
        // Stamp periods on charge/discount entries.
        for (const [entryId, period] of periodByEntryId.entries()) {
          await tx.accountingLedgerEntry.update({
            where: { id: entryId },
            data: { period },
          });
        }

        // Rebuild allocation rows.
        await tx.accountingPaymentAllocation.deleteMany({
          where: { admissionId: admission.id },
        });
        for (const a of allocationCreate) {
          await tx.accountingPaymentAllocation.create({
            data: {
              admissionId: admission.id,
              studentUserId: admission.studentUserId,
              paymentEntryId: a.paymentEntryId,
              period: a.period,
              amount: a.amount,
              createdBy: "system:reconcile",
            },
          });
        }

        // Recompute admission aggregates from the ledger.
        await tx.accountingAdmission.update({
          where: { id: admission.id },
          data: {
            totalCharges: derived.totalCharges,
            totalDiscounts: derived.totalDiscounts,
            totalPaid: derived.totalPaid,
            currentBalance: derived.currentBalance,
            updatedBy: "system:reconcile",
          },
        });
      });
    }
  }

  return {
    dryRun,
    totalAdmissions: admissions.length,
    changedBalances,
    invariantFailures,
    rows,
  };
};
