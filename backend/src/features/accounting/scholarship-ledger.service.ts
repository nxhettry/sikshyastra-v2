/**
 * Writes scholarship discounts to the student ledger for periods that were
 * already billed (retroactive apply), reverses them when an award is revoked
 * or its window shrinks, and keeps payment allocations consistent afterwards.
 *
 * Every function takes a Prisma client/transaction (`db`) so the caller owns
 * atomicity. Planning is read-only and shared with the preview endpoint.
 */

import { accountingService } from "./accounting.service";
import { creditNoteService, periodLabel } from "./credit-note.service";
import {
  ADMISSION_PERIOD,
  OPENING_BALANCE_PERIOD,
  comparePeriods,
  deriveLedgerBalance,
  resolveEntryPeriod,
  roundCurrency,
} from "./ledger-balance";
import {
  awardCoversPeriod,
  computeScholarshipDiscounts,
  monthKeyOf,
  oneTimeRemaining,
  toCalcAward,
  type CalcAward,
  type CalcDiscountLine,
} from "./scholarship-calculator";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";

export interface PlanItem {
  admissionId: string;
  period: string;
  lines: CalcDiscountLine[];
  total: number;
  /** Paid cash this discount would release into advance credit (shown on a credit note). */
  released: number;
}

export interface PlanOptions {
  /** Skip fully paid periods and cap the rest at what is still owed. */
  unpaidOnly?: boolean;
  /** Only these admissions (a year credit applies to its academic year only). */
  admissionIds?: string[];
  /**
   * Also pay the outstanding balance and carried-forward arrears, before any
   * other charge (a year credit of a school without fee setup).
   */
  outstanding?: boolean;
}

/** Heads holding a student's migrated or carried-forward dues. */
export const OUTSTANDING_HEADS = ["opening_balance", "opening_arrears"];

export interface ReleasedCash {
  period: string;
  amount: number;
}

/** Keeps discount lines, in order, until `cap` is used up. */
const capLines = (lines: CalcDiscountLine[], cap: number): CalcDiscountLine[] => {
  const out: CalcDiscountLine[] = [];
  let left = cap;
  for (const line of lines) {
    if (left <= 0) break;
    const amount = roundCurrency(Math.min(line.amount, left));
    out.push({ ...line, amount });
    left = roundCurrency(left - amount);
  }
  return out;
};

export interface ReversalItem {
  admissionId: string;
  period: string;
  headKey: string;
  amount: number;
}

const isVoid = (entry: any) => Boolean(entry.metadata?.void);

export interface Coverage {
  from: string;
  to: string;
}

/**
 * Months a bucket covers: the admission month for "admission", otherwise the
 * billing cycle recorded on its charges (one month for monthly bills).
 */
const coverageOf = (admission: any, entries: any[], period: string): Coverage => {
  if (period === ADMISSION_PERIOD) {
    const month = monthKeyOf(admission.admissionDate);
    return { from: month, to: month };
  }
  let to = period;
  for (const e of entries) {
    const end = e.metadata?.coverageEnd;
    if (e.entryType === "charge" && typeof end === "string" && end > to && resolveEntryPeriod(e) === period) {
      to = end;
    }
  }
  return { from: period, to };
};

/** Billed buckets, oldest first; the outstanding balance only when asked, and then first. */
const billedPeriodsOf = (entries: any[], withOutstanding = false): string[] => {
  const periods = new Set<string>();
  for (const e of entries) {
    if (e.entryType !== "charge") continue;
    const period = resolveEntryPeriod(e);
    if (period !== OPENING_BALANCE_PERIOD || withOutstanding) periods.add(period);
  }
  const rank = (p: string) => (p === OPENING_BALANCE_PERIOD ? 0 : 1);
  return [...periods].sort((a, b) => rank(a) - rank(b) || comparePeriods(a, b));
};

/** An award that also pays the outstanding heads, ahead of its own (no heads = all heads already). */
const withOutstandingHeads = (award: CalcAward): CalcAward =>
  award.scheme.targetHeads.length === 0
    ? award
    : {
        ...award,
        scheme: {
          ...award.scheme,
          targetHeads: [...OUTSTANDING_HEADS, ...award.scheme.targetHeads.filter((h) => !OUTSTANDING_HEADS.includes(h))],
        },
      };

/** Net discount booked by an award per "period:headKey" (reversals subtract). */
const netAwardDiscounts = (entries: any[], awardId: string) => {
  const net = new Map<string, { period: string; headKey: string; amount: number }>();
  for (const e of entries) {
    if (e.entryType !== "discount" || e.metadata?.studentScholarshipId !== awardId) continue;
    const period = resolveEntryPeriod(e);
    const key = `${period}:${e.headKey}`;
    const signed = Math.abs(e.amount) * (isVoid(e) ? -1 : 1);
    const prev = net.get(key) ?? { period, headKey: e.headKey, amount: 0 };
    prev.amount = roundCurrency(prev.amount + signed);
    net.set(key, prev);
  }
  return net;
};

export const planAwardForAdmission = (
  admission: any,
  entries: any[],
  allocations: any[],
  plannedAward: CalcAward,
  options: PlanOptions = {},
): PlanItem[] => {
  if (plannedAward.durationType === "ONE_TIME" && !plannedAward.oneTimePeriod) return [];
  const award = options.outstanding ? withOutstandingHeads(plannedAward) : plannedAward;

  const buckets = deriveLedgerBalance({ entries, allocations }).bucketMap;
  const applied = netAwardDiscounts(entries, award.id);
  const items: PlanItem[] = [];
  let usedSoFar = 0;

  for (const period of billedPeriodsOf(entries, options.outstanding)) {
    const coverage = coverageOf(admission, entries, period);
    // The outstanding balance is paid by a one-time award as if it were its own bill.
    const outstandingBucket = Boolean(options.outstanding) && period === OPENING_BALANCE_PERIOD;
    if (!outstandingBucket && !awardCoversPeriod(award, period, coverage.from, coverage.to)) continue;

    const charges = new Map<string, { label: string; amount: number }>();
    const existing = new Map<string, number>();
    for (const e of entries) {
      if (resolveEntryPeriod(e) !== period) continue;
      if (e.entryType === "charge") {
        const prev = charges.get(e.headKey) ?? { label: e.description, amount: 0 };
        prev.amount = roundCurrency(prev.amount + e.amount);
        charges.set(e.headKey, prev);
      } else if (e.entryType === "discount") {
        const signed = Math.abs(e.amount) * (isVoid(e) ? -1 : 1);
        existing.set(e.headKey, roundCurrency((existing.get(e.headKey) ?? 0) + signed));
      }
    }

    const periodApplied = new Set<string>();
    let periodAppliedTotal = 0;
    for (const headKey of charges.keys()) {
      const already = applied.get(`${period}:${headKey}`)?.amount ?? 0;
      if (already > 0) {
        periodApplied.add(`${award.id}:${headKey}`);
        periodAppliedTotal = roundCurrency(periodAppliedTotal + already);
      }
    }
    const scoped: CalcAward = {
      ...award,
      appliedAmount: roundCurrency(award.appliedAmount + usedSoFar),
      ...(outstandingBucket && { oneTimePeriod: period }),
    };
    const result = computeScholarshipDiscounts({
      chargeLines: [...charges.entries()]
        .filter(([, c]) => c.amount > 0)
        .map(([headKey, c]) => ({ headKey, label: c.label, amount: c.amount })),
      awards: [scoped],
      period,
      coverageMonth: coverage.from,
      coverageEndMonth: coverage.to,
      existingDiscountByHead: existing,
      appliedKeys: periodApplied,
      appliedByAward: new Map([[award.id, periodAppliedTotal]]),
    });
    const bucket = buckets.get(period);
    if (options.unpaidOnly && bucket && bucket.paid > 0 && bucket.due <= 0) continue;
    const lines = options.unpaidOnly && bucket && bucket.paid > 0 ? capLines(result.lines, bucket.due) : result.lines;
    const total = roundCurrency(lines.reduce((s, l) => s + l.amount, 0));
    if (total <= 0) continue;
    if (award.durationType === "ONE_TIME") usedSoFar = roundCurrency(usedSoFar + total);
    const released = bucket ? roundCurrency(Math.max(0, total - bucket.due)) : 0;
    items.push({ admissionId: admission.id, period, lines, total, released: Math.min(released, bucket?.paid ?? 0) });
  }
  return items;
};

export const planReversalForAdmission = (
  admission: any,
  entries: any[],
  awardId: string,
  shouldReverse: (period: string, coverage: Coverage) => boolean,
): ReversalItem[] =>
  [...netAwardDiscounts(entries, awardId).values()]
    .filter(
      (a) => a.amount > 0 && shouldReverse(a.period, coverageOf(admission, entries, a.period)),
    )
    .map((a) => ({
      admissionId: admission.id,
      period: a.period,
      headKey: a.headKey,
      amount: a.amount,
    }));

const loadAdmissions = async (db: any, studentUserId: string) => {
  const admissions = await db.accountingAdmission.findMany({
    where: { studentUserId },
    orderBy: { admissionDate: "asc" },
  });
  const entriesByAdmission = new Map<string, any[]>();
  const allocationsByAdmission = new Map<string, any[]>();
  for (const admission of admissions) {
    const [entries, allocations] = await Promise.all([
      db.accountingLedgerEntry.findMany({
        where: { admissionId: admission.id },
        orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      }),
      db.accountingPaymentAllocation.findMany({ where: { admissionId: admission.id } }),
    ]);
    entriesByAdmission.set(admission.id, entries);
    allocationsByAdmission.set(admission.id, allocations);
  }
  return { admissions, entriesByAdmission, allocationsByAdmission };
};

const planForStudent = async (
  db: any,
  studentUserId: string,
  award: CalcAward,
  options: PlanOptions,
): Promise<PlanItem[]> => {
  const { admissions, entriesByAdmission, allocationsByAdmission } = await loadAdmissions(db, studentUserId);
  const scoped = options.admissionIds
    ? admissions.filter((a: any) => options.admissionIds!.includes(a.id))
    : admissions;
  // A one-time amount is shared by all the student's admissions, not given per admission.
  const items: PlanItem[] = [];
  let used = 0;
  for (const a of scoped) {
    const planned = planAwardForAdmission(
      a,
      entriesByAdmission.get(a.id) ?? [],
      allocationsByAdmission.get(a.id) ?? [],
      { ...award, appliedAmount: roundCurrency(award.appliedAmount + used) },
      options,
    );
    for (const item of planned) used = roundCurrency(used + item.total);
    items.push(...planned);
  }
  return items;
};

export const previewAward = async (
  db: any,
  studentUserId: string,
  award: CalcAward,
  options: PlanOptions = {},
): Promise<{ items: PlanItem[]; total: number; released: number }> => {
  const items = await planForStudent(db, studentUserId, award, options);
  return {
    items,
    total: roundCurrency(items.reduce((s, i) => s + i.total, 0)),
    released: roundCurrency(items.reduce((s, i) => s + i.released, 0)),
  };
};

const baseEntryData = (admission: any, actorId: string, fiscalYearId: string | null) => ({
  admissionId: admission.id,
  studentUserId: admission.studentUserId,
  classId: admission.classId,
  sectionId: admission.sectionId || null,
  batchId: admission.batchId || null,
  academicYear: admission.academicYear,
  entryDate: new Date(),
  createdBy: actorId,
  fiscalYearId,
});

const studentNameOf = async (db: any, userId: string) =>
  (await db.user.findUnique({ where: { id: userId }, select: { fullname: true } }))
    ?.fullname || "Student";

/** Row-locks the admission (as collections do) before its balance is rewritten. */
const loadLockedAdmission = async (db: any, admissionId: string) => {
  await db.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admissionId} FOR UPDATE`;
  return db.accountingAdmission.findUnique({ where: { id: admissionId } });
};

/**
 * Releases cash over-allocated to buckets whose due shrank, then re-spends
 * the freed advance on the oldest unpaid buckets.
 */
export const rebalanceAllocations = async (
  db: any,
  admissionId: string,
  actorId: string,
): Promise<ReleasedCash[]> => {
  const load = async () => {
    const [entries, allocations] = await Promise.all([
      db.accountingLedgerEntry.findMany({ where: { admissionId } }),
      db.accountingPaymentAllocation.findMany({
        where: { admissionId },
        orderBy: { createdAt: "asc" },
      }),
    ]);
    return { allocations, balance: deriveLedgerBalance({ entries, allocations }) };
  };

  const { allocations, balance } = await load();
  const admission = await db.accountingAdmission.findUnique({ where: { id: admissionId } });
  const released: ReleasedCash[] = [];

  for (const bucket of balance.buckets) {
    let excess = roundCurrency(bucket.paid - Math.max(0, bucket.charges - bucket.discounts));
    if (excess <= 0) continue;
    released.push({ period: bucket.period, amount: excess });

    const netByPayment = new Map<string, number>();
    for (const a of allocations.filter((x: any) => x.period === bucket.period)) {
      netByPayment.set(
        a.paymentEntryId,
        roundCurrency((netByPayment.get(a.paymentEntryId) ?? 0) + a.amount),
      );
    }
    for (const [paymentEntryId, net] of [...netByPayment.entries()].reverse()) {
      if (excess <= 0) break;
      const take = roundCurrency(Math.min(net, excess));
      if (take <= 0) continue;
      await db.accountingPaymentAllocation.create({
        data: {
          admissionId,
          studentUserId: admission.studentUserId,
          paymentEntryId,
          period: bucket.period,
          amount: -take,
          createdBy: actorId,
        },
      });
      excess = roundCurrency(excess - take);
    }
  }

  const { balance: after } = await load();
  for (const bucket of after.buckets) {
    if (bucket.due <= 0 || after.advanceCredit <= 0) continue;
    await accountingService.autoConsumeAdvance(db, {
      admissionId,
      studentUserId: admission.studentUserId,
      period: bucket.period,
      maxAmount: bucket.due,
      actorId,
    });
  }
  return released;
};

/** Posts planned discount lines to the ledger, aggregates and GL. */
export const commitAwardPlan = async (
  db: any,
  params: { awardId: string; items: PlanItem[]; actorId: string; noteReason: string },
) => {
  const fiscalYearId = await resolveCurrentFiscalYearId(db);
  const byAdmission = new Map<string, PlanItem[]>();
  for (const item of params.items) {
    byAdmission.set(item.admissionId, [...(byAdmission.get(item.admissionId) ?? []), item]);
  }

  let grandTotal = 0;
  for (const [admissionId, items] of byAdmission) {
    const admission = await loadLockedAdmission(db, admissionId);
    let running = admission.currentBalance;
    let total = 0;

    for (const item of items) {
      for (const line of item.lines) {
        running = roundCurrency(running - line.amount);
        total = roundCurrency(total + line.amount);
        await db.accountingLedgerEntry.create({
          data: {
            ...baseEntryData(admission, params.actorId, fiscalYearId),
            entryType: "discount",
            headKey: line.headKey,
            description: `Scholarship: ${line.label} (${periodLabel(item.period)})`,
            amount: -line.amount,
            runningBalance: running,
            period: item.period,
            metadata: {
              source: "scholarship_retro",
              studentScholarshipId: params.awardId,
              ...(item.period !== ADMISSION_PERIOD ? { billingMonth: item.period } : {}),
            },
          },
        });
      }
    }

    await db.accountingAdmission.update({
      where: { id: admissionId },
      data: {
        totalDiscounts: roundCurrency(admission.totalDiscounts + total),
        currentBalance: running,
        updatedBy: params.actorId,
      },
    });
    await accountingService.postScholarshipGL(db, {
      admissionId,
      admissionNo: admission.admissionNo,
      studentId: admission.studentUserId,
      studentName: await studentNameOf(db, admission.studentUserId),
      amount: total,
      entryDate: new Date(),
      actorId: params.actorId,
      memo: "Scholarship applied to billed periods",
    });
    const released = await rebalanceAllocations(db, admissionId, params.actorId);
    await creditNoteService.issueAuto(db, {
      admission,
      released,
      reason: params.noteReason,
      actorId: params.actorId,
    });
    grandTotal = roundCurrency(grandTotal + total);
  }
  return grandTotal;
};

/** Writes void-style reversal entries for an award's discounts. */
export const commitReversals = async (
  db: any,
  params: { awardId: string; items: ReversalItem[]; actorId: string; reason: string },
) => {
  const fiscalYearId = await resolveCurrentFiscalYearId(db);
  const byAdmission = new Map<string, ReversalItem[]>();
  for (const item of params.items) {
    byAdmission.set(item.admissionId, [...(byAdmission.get(item.admissionId) ?? []), item]);
  }

  let grandTotal = 0;
  for (const [admissionId, items] of byAdmission) {
    const admission = await loadLockedAdmission(db, admissionId);
    let running = admission.currentBalance;
    let total = 0;

    for (const item of items) {
      running = roundCurrency(running + item.amount);
      total = roundCurrency(total + item.amount);
      await db.accountingLedgerEntry.create({
        data: {
          ...baseEntryData(admission, params.actorId, fiscalYearId),
          entryType: "discount",
          headKey: item.headKey,
          description: `Scholarship reversal (${periodLabel(item.period)}): ${params.reason}`,
          amount: -item.amount,
          runningBalance: running,
          period: item.period,
          metadata: {
            void: true,
            source: "scholarship_reversal",
            studentScholarshipId: params.awardId,
          },
        },
      });
    }

    await db.accountingAdmission.update({
      where: { id: admissionId },
      data: {
        totalDiscounts: roundCurrency(admission.totalDiscounts - total),
        currentBalance: running,
        updatedBy: params.actorId,
      },
    });
    await accountingService.postScholarshipGL(db, {
      admissionId,
      admissionNo: admission.admissionNo,
      studentId: admission.studentUserId,
      studentName: await studentNameOf(db, admission.studentUserId),
      amount: -total,
      entryDate: new Date(),
      actorId: params.actorId,
      memo: "Scholarship reversed",
    });
    await rebalanceAllocations(db, admissionId, params.actorId);
    grandTotal = roundCurrency(grandTotal + total);
  }
  return grandTotal;
};

export const planAwardForStudent = (
  db: any,
  studentUserId: string,
  award: CalcAward,
  options: PlanOptions = {},
) => planForStudent(db, studentUserId, award, options);

export const planReversalForStudent = async (
  db: any,
  studentUserId: string,
  awardId: string,
  shouldReverse: (period: string, coverage: Coverage) => boolean,
) => {
  const { admissions, entriesByAdmission } = await loadAdmissions(db, studentUserId);
  return admissions.flatMap((a: any) =>
    planReversalForAdmission(a, entriesByAdmission.get(a.id) ?? [], awardId, shouldReverse),
  );
};

export { oneTimeRemaining, toCalcAward };
