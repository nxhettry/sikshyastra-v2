/**
 * Student fee installment schedule. Each admission gets one row per billing
 * cycle of its course session. PENDING rows are a projection of the fee rule,
 * session and scholarships, rebuilt whenever they are read or a scholarship
 * changes; the billing run turns a row BILLED. Paid / partial / overdue are
 * derived from the ledger bucket of the row's period, never stored.
 */

import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { accountingService } from "./accounting.service";
import {
  billingPeriodsBetween,
  billingStartMonth,
  formatMonthRange,
  monthRange,
  scheduleEndMonth,
  type BillingPeriod,
  type CycleConfig,
} from "./billing-cycle";
import { chargeLinesForPeriod, type ChargeLine } from "./billing-utils";
import { resolveCycleConfig } from "./course-session.service";
import {
  ADMISSION_PERIOD,
  OPENING_BALANCE_PERIOD,
  deriveLedgerBalance,
  resolveEntryPeriod,
  roundCurrency,
  type LedgerBucket,
} from "./ledger-balance";
import { computeScholarshipDiscounts, toCalcAward, type CalcAward } from "./scholarship-calculator";
import { getBillableAwards } from "./scholarship.service";
import { schoolMonthKeyOf, startOfSchoolDay, startOfSchoolMonth } from "./school-time";

const db = prisma as any;
const DAY_MS = 24 * 60 * 60 * 1000;

export type InstallmentLine = { headKey: string; label: string; amount: number };

export interface InstallmentDraft {
  period: string;
  coverageEnd: string;
  label: string;
  months: number;
  dueDate: Date;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  lines: { charges: InstallmentLine[]; discounts: InstallmentLine[] };
}

export type InstallmentStatus = "UPCOMING" | "DUE" | "OVERDUE" | "PARTIAL" | "PAID" | "WAIVED";

const sum = (lines: { amount: number }[]) => roundCurrency(lines.reduce((s, l) => s + l.amount, 0));

export const feeDueDaysOf = async (client: any = db): Promise<number> => {
  const school = await client.school.findUnique({
    where: { id: getCurrentSchoolId() },
    select: { feeDueDays: true },
  });
  return school?.feeDueDays ?? 15;
};

/** Pay-by date: `dueDays` after the later of the bill's first month and the admission day. */
export const installmentDueDate = (firstMonth: string, admissionDate: Date, dueDays: number): Date => {
  const opens = Math.max(startOfSchoolMonth(firstMonth).getTime(), startOfSchoolDay(admissionDate).getTime());
  return new Date(opens + dueDays * DAY_MS);
};

export const draftFromLines = (
  billingPeriod: BillingPeriod,
  charges: ChargeLine[],
  discounts: InstallmentLine[],
  dueDate: Date,
): InstallmentDraft => {
  const grossAmount = sum(charges);
  const discountAmount = sum(discounts);
  return {
    period: billingPeriod.period,
    coverageEnd: billingPeriod.coverageEnd,
    label: billingPeriod.label,
    months: billingPeriod.months.length,
    dueDate,
    grossAmount,
    discountAmount,
    netAmount: roundCurrency(grossAmount - discountAmount),
    lines: {
      charges: charges.map(({ headKey, label, amount }) => ({ headKey, label, amount })),
      discounts,
    },
  };
};

const toRow = (admission: any, draft: InstallmentDraft, status: "PENDING" | "BILLED") => ({
  admissionId: admission.id,
  studentUserId: admission.studentUserId,
  period: draft.period,
  coverageEnd: draft.coverageEnd,
  label: draft.label,
  months: draft.months,
  dueDate: draft.dueDate,
  grossAmount: draft.grossAmount,
  discountAmount: draft.discountAmount,
  netAmount: draft.netAmount,
  lines: draft.lines,
  status,
  billedAt: status === "BILLED" ? new Date() : null,
});

/** Applies one bill's one-time usage to the in-memory awards so later bills see what is left. */
const consumeOneTime = (awards: CalcAward[], usage: Map<string, number>) => {
  for (const award of awards) {
    const used = usage.get(award.id);
    if (used) award.appliedAmount = roundCurrency(award.appliedAmount + used);
  }
};

/**
 * Projects every not-yet-billed installment of an admission: same charge and
 * scholarship maths the billing run posts with.
 */
const planUnbilled = async (
  client: any,
  admission: any,
  billedPeriods: Set<string>,
  config?: CycleConfig,
): Promise<InstallmentDraft[]> => {
  const cycleConfig = config ?? (await resolveCycleConfig(client, admission));
  const startMonth = billingStartMonth(cycleConfig, schoolMonthKeyOf(new Date(admission.admissionDate)));
  const periods = billingPeriodsBetween(cycleConfig, startMonth, scheduleEndMonth(cycleConfig, startMonth)).filter(
    (p) => !billedPeriods.has(p.period),
  );
  if (periods.length === 0) return [];

  const feeRule = await accountingService.resolveFeeRule({
    classId: admission.classId,
    sectionId: admission.sectionId || undefined,
    batchId: admission.batchId || undefined,
    academicYear: admission.academicYear,
  });
  if (!feeRule) return [];

  const [profile, dueDays] = await Promise.all([
    client.studentProfile.findUnique({ where: { userId: admission.studentUserId }, select: { id: true } }),
    feeDueDaysOf(client),
  ]);
  const awards: CalcAward[] = profile ? (await getBillableAwards(client, profile.id)).map(toCalcAward) : [];

  const drafts: InstallmentDraft[] = [];
  for (const billingPeriod of periods) {
    const charges = chargeLinesForPeriod(feeRule.heads, cycleConfig, billingPeriod);
    if (sum(charges) <= 0) continue;
    const calc = computeScholarshipDiscounts({
      chargeLines: charges,
      awards,
      period: billingPeriod.period,
      coverageMonth: billingPeriod.period,
      coverageEndMonth: billingPeriod.coverageEnd,
    });
    consumeOneTime(awards, calc.oneTimeUsage);
    drafts.push(
      draftFromLines(
        billingPeriod,
        charges,
        calc.lines.map(({ headKey, label, amount }) => ({ headKey, label, amount })),
        installmentDueDate(billingPeriod.months[0], new Date(admission.admissionDate), dueDays),
      ),
    );
  }
  return drafts;
};

const billedPeriodsOf = async (client: any, admissionId: string): Promise<Set<string>> => {
  const [runs, rows] = await Promise.all([
    client.monthlyBillingRun.findMany({
      where: { admissionId, status: "success" },
      select: { billingMonth: true },
    }),
    client.studentFeeInstallment.findMany({
      where: { admissionId, status: "BILLED" },
      select: { period: true },
    }),
  ]);
  return new Set<string>([...runs.map((r: any) => r.billingMonth), ...rows.map((r: any) => r.period)]);
};

/** BILLED rows for cycles posted before schedules existed, rebuilt from the ledger. */
const backfillBilled = async (client: any, admission: any, entries: any[], buckets: Map<string, LedgerBucket>) => {
  const existing = await client.studentFeeInstallment.count({ where: { admissionId: admission.id } });
  if (existing > 0) return;

  const dueDays = await feeDueDaysOf(client);
  const byPeriod = new Map<string, any[]>();
  for (const entry of entries) {
    if (entry.entryType !== "charge" && entry.entryType !== "discount") continue;
    const period = resolveEntryPeriod(entry);
    if (period === ADMISSION_PERIOD || period === OPENING_BALANCE_PERIOD || !/^\d{4}-\d{2}$/.test(period)) continue;
    byPeriod.set(period, [...(byPeriod.get(period) ?? []), entry]);
  }

  const rows = [...byPeriod.entries()].map(([period, periodEntries]) => {
    const coverageEnd = periodEntries.reduce((end: string, e: any) => {
      const value = e.metadata?.coverageEnd;
      return typeof value === "string" && value > end ? value : end;
    }, period);
    const charges = periodEntries
      .filter((e: any) => e.entryType === "charge")
      .map((e: any) => ({ headKey: e.headKey, label: e.description, amount: e.amount }));
    const discounts = periodEntries
      .filter((e: any) => e.entryType === "discount")
      .map((e: any) => ({ headKey: e.headKey, label: e.description, amount: Math.abs(e.amount) }));
    const bucket = buckets.get(period);
    const billingPeriod: BillingPeriod = {
      period,
      coverageEnd,
      months: monthRange(period, coverageEnd),
      label: formatMonthRange(period, coverageEnd),
    };
    const draft = draftFromLines(
      billingPeriod,
      charges,
      discounts,
      installmentDueDate(period, new Date(admission.admissionDate), dueDays),
    );
    return toRow(admission, {
      ...draft,
      grossAmount: bucket?.charges ?? draft.grossAmount,
      discountAmount: bucket?.discounts ?? draft.discountAmount,
      netAmount: roundCurrency((bucket?.charges ?? draft.grossAmount) - (bucket?.discounts ?? draft.discountAmount)),
    }, "BILLED");
  });
  if (rows.length > 0) await client.studentFeeInstallment.createMany({ data: rows });
};

const statusOf = (row: any, bucket: LedgerBucket | undefined, today: Date): InstallmentStatus => {
  if (row.status === "PENDING") return "UPCOMING";
  const net = bucket ? roundCurrency(bucket.charges - bucket.discounts) : row.netAmount;
  if (net <= 0) return "WAIVED";
  const due = bucket?.due ?? net;
  if (due <= 0) return "PAID";
  if (new Date(row.dueDate) < today) return "OVERDUE";
  return (bucket?.paid ?? 0) > 0 ? "PARTIAL" : "DUE";
};

const loadLedger = async (client: any, admissionId: string) => {
  const [entries, allocations] = await Promise.all([
    client.accountingLedgerEntry.findMany({ where: { admissionId } }),
    client.accountingPaymentAllocation.findMany({ where: { admissionId } }),
  ]);
  return { entries, balance: deriveLedgerBalance({ entries, allocations }) };
};

class InstallmentService {
  /** Replaces an admission's PENDING rows with a fresh projection. */
  async rebuildPending(client: any, admissionId: string) {
    const admission = await client.accountingAdmission.findUnique({ where: { id: admissionId } });
    if (!admission) return;
    await client.studentFeeInstallment.deleteMany({ where: { admissionId, status: "PENDING" } });
    if (admission.status !== "active") return;

    const drafts = await planUnbilled(client, admission, await billedPeriodsOf(client, admissionId));
    if (drafts.length > 0) {
      await client.studentFeeInstallment.createMany({
        data: drafts.map((d) => toRow(admission, d, "PENDING")),
      });
    }
  }

  /** Rebuilds the schedules of every active admission of a student (after a scholarship change). */
  async rebuildForStudent(client: any, studentUserId: string) {
    const admissions = await client.accountingAdmission.findMany({
      where: { studentUserId, status: "active" },
      select: { id: true },
    });
    for (const a of admissions) await this.rebuildPending(client, a.id);
  }

  /** Best-effort rebuild outside a request's transaction; a read refreshes it anyway. */
  async rebuildQuietly(admissionIds: string[]) {
    for (const id of admissionIds) {
      try {
        await this.rebuildPending(db, id);
      } catch (error) {
        console.error(`[installments] Could not rebuild schedule for admission ${id}:`, error);
      }
    }
  }

  /** Records the bill the billing run just posted for a cycle. */
  async markBilled(tx: any, admission: any, draft: InstallmentDraft) {
    await tx.studentFeeInstallment.deleteMany({ where: { admissionId: admission.id, period: draft.period } });
    await tx.studentFeeInstallment.create({ data: toRow(admission, draft, "BILLED") });
  }

  /**
   * Makes an admission's schedule current: BILLED rows for cycles posted
   * before schedules existed, then a fresh projection of the rest.
   */
  async ensureSchedule(client: any, admission: any) {
    const ledger = await loadLedger(client, admission.id);
    await backfillBilled(client, admission, ledger.entries, ledger.balance.bucketMap);
    await this.rebuildPending(client, admission.id);
    return ledger;
  }

  /** The student's current schedule with live paid / due figures. */
  async listForStudent(studentUserId: string) {
    const latest = { orderBy: { admissionDate: "desc" as const } };
    const admission =
      (await db.accountingAdmission.findFirst({ where: { studentUserId, status: "active" }, ...latest })) ??
      (await db.accountingAdmission.findFirst({ where: { studentUserId }, ...latest }));
    if (!admission) return { admission: null, installments: [], totals: null };

    const { balance } = await this.ensureSchedule(db, admission);

    const rows = await db.studentFeeInstallment.findMany({
      where: { admissionId: admission.id },
      orderBy: { period: "asc" },
    });
    const today = startOfSchoolDay();
    const installments = rows.map((row: any) => {
      const bucket = row.status === "BILLED" ? balance.bucketMap.get(row.period) : undefined;
      const grossAmount = bucket ? bucket.charges : row.grossAmount;
      const discountAmount = bucket ? bucket.discounts : row.discountAmount;
      const netAmount = roundCurrency(grossAmount - discountAmount);
      return {
        id: row.id,
        period: row.period,
        coverageEnd: row.coverageEnd,
        label: row.label,
        months: row.months,
        dueDate: row.dueDate,
        status: statusOf(row, bucket, today),
        grossAmount,
        discountAmount,
        netAmount,
        paidAmount: bucket?.paid ?? 0,
        dueAmount: row.status === "BILLED" ? (bucket?.due ?? netAmount) : netAmount,
        lines: row.lines,
      };
    });

    type Row = (typeof installments)[number];
    const totalOf = (pick: (i: Row) => number, keep: (i: Row) => boolean = () => true) =>
      roundCurrency(installments.filter(keep).reduce((s: number, i: Row) => s + pick(i), 0));

    return {
      admission: {
        id: admission.id,
        admissionNo: admission.admissionNo,
        academicYear: admission.academicYear,
        status: admission.status,
      },
      installments,
      totals: {
        scheduled: totalOf((i) => i.netAmount),
        paid: totalOf((i) => i.paidAmount),
        due: totalOf((i) => i.dueAmount, (i) => i.status !== "UPCOMING"),
        overdue: totalOf((i) => i.dueAmount, (i) => i.status === "OVERDUE"),
        upcoming: totalOf((i) => i.netAmount, (i) => i.status === "UPCOMING"),
      },
    };
  }

  /** Billed installments past their pay-by date with money still owed, oldest first. */
  async listOverdue(filters: { classId?: string } = {}) {
    const today = startOfSchoolDay();
    const rows = await db.studentFeeInstallment.findMany({
      where: {
        status: "BILLED",
        dueDate: { lt: today },
        admission: { status: "active", ...(filters.classId && { classId: filters.classId }) },
      },
      orderBy: { dueDate: "asc" },
      include: { admission: { select: { admissionNo: true, classId: true, sectionId: true } } },
    });
    if (rows.length === 0) return [];

    const admissionIds = [...new Set<string>(rows.map((r: any) => r.admissionId))];
    const [entries, allocations, users] = await Promise.all([
      db.accountingLedgerEntry.findMany({
        where: { admissionId: { in: admissionIds } },
        select: { admissionId: true, entryType: true, amount: true, period: true, metadata: true },
      }),
      db.accountingPaymentAllocation.findMany({
        where: { admissionId: { in: admissionIds } },
        select: { admissionId: true, period: true, amount: true },
      }),
      db.user.findMany({
        where: { id: { in: [...new Set(rows.map((r: any) => r.studentUserId))] } },
        select: { id: true, fullname: true },
      }),
    ]);
    const group = (items: any[]) => {
      const map = new Map<string, any[]>();
      for (const item of items) {
        const list = map.get(item.admissionId);
        if (list) list.push(item);
        else map.set(item.admissionId, [item]);
      }
      return map;
    };
    const entriesBy = group(entries);
    const allocationsBy = group(allocations);
    const balances = new Map(
      admissionIds.map((id) => [
        id,
        deriveLedgerBalance({ entries: entriesBy.get(id) ?? [], allocations: allocationsBy.get(id) ?? [] }),
      ]),
    );
    const nameOf = new Map(users.map((u: any) => [u.id, u.fullname]));

    return rows
      .map((row: any) => {
        const due = balances.get(row.admissionId)?.bucketMap.get(row.period)?.due ?? 0;
        return {
          installmentId: row.id,
          admissionId: row.admissionId,
          admissionNo: row.admission.admissionNo,
          classId: row.admission.classId,
          sectionId: row.admission.sectionId,
          studentUserId: row.studentUserId,
          studentName: nameOf.get(row.studentUserId) ?? "Student",
          period: row.period,
          label: row.label,
          dueDate: row.dueDate,
          dueAmount: due,
          daysOverdue: Math.floor((today.getTime() - new Date(row.dueDate).getTime()) / DAY_MS),
        };
      })
      .filter((r: any) => r.dueAmount > 0);
  }
}

export const installmentService = new InstallmentService();
