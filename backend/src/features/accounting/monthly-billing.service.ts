/**
 * Monthly billing service.
 *
 * Runs once per month (1st @ 01:00 local) via node-cron, and can also be
 * triggered manually by an accountant through POST /api/accounting/
 * monthly-billing/run. Each admission is billed once per billing cycle of its
 * course session (monthly, quarterly, half-yearly, yearly or per semester —
 * see billing-cycle.ts), only inside the session's dates; the bill posts on
 * the cycle's first month, is keyed by it and marks that installment BILLED.
 * For every active AccountingAdmission it:
 *
 *   1. Resolves the best-fit AccountingFeeRule (class > section > batch > year).
 *   2. Builds charge lines from the rule's non-optional recurring `heads`
 *      (chargeLinesForPeriod); a late joiner is billed from the session
 *      start. One-time heads are charged at
 *      admission, not here.
 *   3. Inside a single Prisma transaction:
 *        a. Inserts a MonthlyBillingRun row (admissionId+billingMonth is
 *           unique — concurrent runs raise P2002 and bail out cleanly).
 *        b. Writes one AccountingLedgerEntry per charge line.
 *        c. Bumps AccountingAdmission.totalCharges + currentBalance.
 *        d. Posts the balanced GL JV (DR Student Receivable / CR fee income)
 *           via AccountingService.postMonthlyBillingGL.
 *
 * Failures are caught per-admission so one broken record doesn't block the
 * whole run; a "failed" MonthlyBillingRun row is written so operators can
 * triage and retry. Re-running for the same billingMonth is safe — already-
 * billed admissions short-circuit on the duplicate-key check.
 */

import {
  accountingAdmissionRepo,
  accountingPrisma,
  monthlyBillingRunRepo,
  studentProfileRepo,
  userRepo,
} from "./accounting.repo";
import { accountingService } from "./accounting.service";
import {
  getBillableAwards,
  lockScholarshipHolder,
  scholarshipService,
} from "./scholarship.service";
import {
  computeScholarshipDiscounts,
  toCalcAward,
  type CalcDiscountLine,
} from "./scholarship-calculator";
import { chargeLinesForPeriod } from "./billing-utils";
import {
  billingPeriodsBetween,
  billingStartMonth,
  type BillingPeriod,
  type CycleConfig,
} from "./billing-cycle";
import { createCycleResolver } from "./course-session.service";
import {
  draftFromLines,
  feeDueDaysOf,
  installmentDueDate,
  installmentService,
} from "./installment.service";
import { schoolMonthKeyOf } from "./school-time";
import { autoBillingDisabledError, isAutoBillingEnabled } from "./auto-billing";
import prisma from "../../lib/prisma";
import { isSchoolInMaintenance, maintenanceError } from "../../lib/school-maintenance";
import { getCurrentSchoolId, runWithSchool } from "../../lib/tenant-context";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";

const CRON_ACTOR_ID = "system:monthly-billing-cron";

const roundCurrency = (value: number) => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

// The school's month, not the server's: the 01:00 run on the 1st (Nepal time)
// is still the previous day on a UTC server.
const currentBillingMonth = (): string => schoolMonthKeyOf(new Date());

// Calendar month ("YYYY-MM") an admission belongs to, in school time.
const admissionMonthOf = (date: Date): string => schoolMonthKeyOf(new Date(date));

type PerStudentOutcome = {
  admissionId: string;
  status: "success" | "skipped" | "failed";
  amount: number;
  reason?: string;
};

type MonthlyBillingResult = {
  billingMonth: string;
  totalAdmissions: number;
  successCount: number;
  skippedCount: number;
  failedCount: number;
  alreadyBilledCount: number;
  totalBilled: number;
  runAt: Date;
  outcomes: PerStudentOutcome[];
};

type RunOptions = {
  billingMonth?: string;
  actorId?: string;
};

class MonthlyBillingService {
  /**
   * Cron/API entrypoint. Runs the billing cycle independently for every
   * active school, each inside its own tenant context — one school's billing
   * run is fully isolated from every other's (separate MonthlyBillingRun
   * rows, separate ledger, no cross-school data ever touched in one pass).
   */
  async runMonthlyBilling(options: RunOptions = {}): Promise<MonthlyBillingResult[]> {
    const schools = await prisma.school.findMany({ where: { isActive: true, isMaintenance: false } });

    const results: MonthlyBillingResult[] = [];
    for (const school of schools) {
      if (await isSchoolInMaintenance(school.id)) continue;
      if (!(await isAutoBillingEnabled(school.id))) continue;
      try {
        const result = await runWithSchool(school.id, () => this.runMonthlyBillingForSchool(options));
        results.push(result);
      } catch (error) {
        if ((error as { details?: { code?: string } }).details?.code === "SCHOOL_MAINTENANCE") continue;
        throw error;
      }
    }

    return results;
  }

  /**
   * Iterates active admissions sequentially (small enough volume that
   * parallelism isn't worth the contention complexity) and returns a
   * structured summary suitable for both logging and API responses. Must
   * run inside an active tenant context (see runMonthlyBilling above).
   */
  async runMonthlyBillingForSchool(options: RunOptions = {}): Promise<MonthlyBillingResult> {
    const schoolId = getCurrentSchoolId();
    if (await isSchoolInMaintenance(schoolId)) throw maintenanceError();
    if (!(await isAutoBillingEnabled(schoolId))) throw autoBillingDisabledError();
    const targetMonth = options.billingMonth || currentBillingMonth();
    const actorId = options.actorId || CRON_ACTOR_ID;
    const runAt = new Date();

    // Reads derive expiry on the fly; this persists it once per run.
    await scholarshipService.expireElapsed();

    const admissions = await accountingAdmissionRepo.findMany({
      where: { status: "active" },
      orderBy: [{ admissionNo: "asc" }],
    });

    // Pre-fetch every SUCCESSFUL billing already on record for these admissions
    // (any month, not just the target). Catch-up bills each student from their
    // admission month through the target month, skipping months that already
    // succeeded. Keyed "admissionId:YYYY-MM".
    const successRows: Array<{ admissionId: string; billingMonth: string }> =
      admissions.length
        ? await monthlyBillingRunRepo.findMany({
            where: {
              admissionId: { in: admissions.map((a: any) => a.id) },
              status: "success",
            },
            select: { admissionId: true, billingMonth: true },
          })
        : [];
    const billedSet = new Set(
      successRows.map((row) => `${row.admissionId}:${row.billingMonth}`),
    );

    // Snapshot student names once for journal narration / error logs.
    const studentIds = [
      ...new Set(admissions.map((admission: any) => admission.studentUserId)),
    ];
    const students = studentIds.length
      ? await userRepo.findMany({
          where: { id: { in: studentIds } },
          select: { id: true, fullname: true },
        })
      : [];
    const studentNameMap = new Map<string, string>(
      students.map((student: any) => [student.id, student.fullname] as [string, string])
    );

    // Batch-fetch student profile IDs (needed to query scholarships per student).
    const profiles = studentIds.length
      ? await studentProfileRepo.findMany({
          where: { userId: { in: studentIds } },
          select: { id: true, userId: true },
        })
      : [];
    const profileIdByUserId = new Map<string, string>(
      profiles.map((p: any) => [p.userId, p.id] as [string, string])
    );

    const resolveCycle = createCycleResolver();
    const dueDays = await feeDueDaysOf();
    const outcomes: PerStudentOutcome[] = [];
    let successCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let totalBilled = 0;
    let alreadyBilledCount = 0;

    billingLoop: for (const admission of admissions) {
      // Catch-up: bill every cycle of the session from the student's billing
      // start through the one holding the target month. Yields [] for students
      // admitted after the target; the first cycle is billed only from the
      // billing start (the session start for a late joiner).
      const config = await resolveCycle(admission);
      const startMonth = billingStartMonth(config, admissionMonthOf(admission.admissionDate));
      const periods = billingPeriodsBetween(config, startMonth, targetMonth);

      for (const billingPeriod of periods) {
        const month = billingPeriod.period;
        if (await isSchoolInMaintenance(schoolId)) {
          console.info(`[monthly-billing] Paused school ${schoolId} for maintenance`);
          break billingLoop;
        }
        if (billedSet.has(`${admission.id}:${month}`)) {
          // Already billed successfully in a prior run — not an action now.
          alreadyBilledCount += 1;
          continue;
        }

        try {
          const outcome = await this.billOneAdmission({
            admission,
            studentName:
              studentNameMap.get(admission.studentUserId) || "Student",
            studentProfileId: profileIdByUserId.get(admission.studentUserId),
            billingPeriod,
            config,
            dueDays,
            runAt,
            actorId,
          });

          outcomes.push(outcome);
          if (outcome.status === "success") {
            successCount += 1;
            totalBilled = roundCurrency(totalBilled + outcome.amount);
          } else if (outcome.status === "skipped") {
            skippedCount += 1;
          }
        } catch (error: any) {
          // Concurrent run won the unique-key race — treat as already billed.
          if (error?.code === "P2002") {
            alreadyBilledCount += 1;
            continue;
          }

          const message =
            typeof error?.message === "string"
              ? error.message
              : "Unknown billing error";
          console.error(
            `[monthly-billing] Failed admission ${admission.id} (${admission.admissionNo}) for ${month}:`,
            error
          );

          // Best-effort failure record so operators can see what blew up.
          try {
            await monthlyBillingRunRepo.create({
              data: {
                admissionId: admission.id,
                studentUserId: admission.studentUserId,
                billingMonth: month,
                status: "failed",
                amount: 0,
                errorMessage: message.slice(0, 1000),
                runAt,
                createdBy: actorId,
              },
            });
          } catch (logError) {
            console.error(
              `[monthly-billing] Failed to persist failure row for ${admission.id} ${month}:`,
              logError
            );
          }

          outcomes.push({
            admissionId: admission.id,
            status: "failed",
            amount: 0,
            reason: message,
          });
          failedCount += 1;
        }
      }
    }

    return {
      billingMonth: targetMonth,
      totalAdmissions: admissions.length,
      successCount,
      skippedCount,
      failedCount,
      alreadyBilledCount,
      totalBilled,
      runAt,
      outcomes,
    };
  }

  /**
   * Lightweight read for the admin UI / debugging.
   */
  async listRuns(billingMonth?: string) {
    const where = billingMonth ? { billingMonth } : {};
    const rows = await monthlyBillingRunRepo.findMany({
      where,
      orderBy: [{ runAt: "desc" }],
      take: 500,
    });
    return rows;
  }

  /**
   * Posts one admission's fees for one billing cycle in a single transaction. Splits out of
   * the main loop so the unique-constraint P2002 propagates cleanly and the
   * whole transaction (audit row + ledger + admission update + GL JV) rolls
   * back atomically on any inner failure.
   */
  private async billOneAdmission(params: {
    admission: any;
    studentName: string;
    studentProfileId?: string;
    billingPeriod: BillingPeriod;
    config: CycleConfig;
    dueDays: number;
    runAt: Date;
    actorId: string;
  }): Promise<PerStudentOutcome> {
    const { admission, studentName, studentProfileId, billingPeriod, runAt, actorId } = params;
    const billingMonth = billingPeriod.period;

    const feeRule = await accountingService.resolveFeeRule({
      classId: admission.classId,
      sectionId: admission.sectionId || undefined,
      batchId: admission.batchId || undefined,
      academicYear: admission.academicYear,
    });

    if (!feeRule) {
      await this.recordSkip({
        admissionId: admission.id,
        studentUserId: admission.studentUserId,
        billingMonth,
        runAt,
        actorId,
        reason: "No active fee rule resolved for class/section/batch.",
      });
      return {
        admissionId: admission.id,
        status: "skipped",
        amount: 0,
        reason: "No fee rule",
      };
    }

    const chargeLines = chargeLinesForPeriod(feeRule.heads, params.config, billingPeriod);
    const totalCharges = roundCurrency(
      chargeLines.reduce((sum, line) => sum + line.amount, 0)
    );

    if (totalCharges <= 0) {
      await this.recordSkip({
        admissionId: admission.id,
        studentUserId: admission.studentUserId,
        billingMonth,
        runAt,
        actorId,
        reason: "Fee rule has no non-optional recurring heads with amount > 0.",
      });
      return {
        admissionId: admission.id,
        status: "skipped",
        amount: 0,
        reason: "No recurring charges",
      };
    }

    return accountingPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);

      // Locks: student's scholarships first (same order as award/revoke), then
      // the admission. The admission is re-read because catch-up bills several
      // months in one run and the row loaded at run start goes stale.
      let discountLines: CalcDiscountLine[] = [];
      let oneTimeUsage = new Map<string, number>();
      if (studentProfileId) {
        await lockScholarshipHolder(tx, studentProfileId);
        const awards = await getBillableAwards(tx, studentProfileId);
        const calc = computeScholarshipDiscounts({
          chargeLines,
          awards: awards.map(toCalcAward),
          period: billingMonth,
          coverageMonth: billingMonth,
          coverageEndMonth: billingPeriod.coverageEnd,
        });
        discountLines = calc.lines;
        oneTimeUsage = calc.oneTimeUsage;
      }
      await tx.$queryRaw`SELECT id FROM "AccountingAdmission" WHERE id = ${admission.id} FOR UPDATE`;
      const current = await tx.accountingAdmission.findUnique({ where: { id: admission.id } });

      const totalDiscounts = roundCurrency(
        discountLines.reduce((sum, l) => sum + l.amount, 0)
      );
      const netCharges = roundCurrency(totalCharges - totalDiscounts);

      // (a0) Clear any prior non-success run for this month (e.g. a "skipped"
      // row from when a head was optional, or a "failed" retry) so this fresh
      // attempt can record success. The unique key is (admissionId,
      // billingMonth); a successful row is never deleted, so true duplicates
      // still raise P2002 below.
      await tx.monthlyBillingRun.deleteMany({
        where: {
          admissionId: admission.id,
          billingMonth,
          status: { not: "success" },
        },
      });

      // (a) Idempotency guard. Insert this so a concurrent/double success
      // raises P2002 and short-circuits the rest of the transaction.
      await tx.monthlyBillingRun.create({
        data: {
          admissionId: admission.id,
          studentUserId: admission.studentUserId,
          billingMonth,
          status: "success",
          amount: netCharges,
          runAt,
          createdBy: actorId,
          fiscalYearId,
        },
      });

      // (b) Ledger entries — one per charge line, running balance maintained
      // the same way createBulkCharge does it.
      let runningBalance = current.currentBalance;
      const entryDate = runAt;

      for (const line of chargeLines) {
        runningBalance = roundCurrency(runningBalance + line.amount);
        await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: "charge",
            headKey: line.headKey,
            description: `${line.label} (${billingPeriod.label})`,
            amount: line.amount,
            runningBalance,
            period: billingMonth,
            entryDate,
            metadata: {
              source: "monthly_billing",
              billingMonth,
              coverageEnd: billingPeriod.coverageEnd,
              months: billingPeriod.months.length,
            },
            createdBy: actorId,
            fiscalYearId,
          },
        });
      }

      // (b2) Discount ledger entries — negative entries reduce the balance.
      for (const line of discountLines) {
        runningBalance = roundCurrency(runningBalance - line.amount);
        await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: admission.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: "discount",
            headKey: line.headKey,
            description: `Scholarship: ${line.label} (${billingPeriod.label})`,
            amount: -line.amount,
            runningBalance,
            period: billingMonth,
            entryDate,
            metadata: {
              source: "scholarship_discount",
              billingMonth,
              studentScholarshipId: line.awardId,
            },
            createdBy: actorId,
            fiscalYearId,
          },
        });
      }

      for (const [awardId, used] of oneTimeUsage) {
        await scholarshipService.recordOneTimeUsage(tx, awardId, used);
      }

      // (c) Bump aggregates on the admission cache.
      await tx.accountingAdmission.update({
        where: { id: admission.id },
        data: {
          totalCharges: roundCurrency(current.totalCharges + totalCharges),
          totalDiscounts: roundCurrency(current.totalDiscounts + totalDiscounts),
          currentBalance: runningBalance,
          updatedBy: actorId,
        },
      });

      // (c2) Auto-apply any advance credit to this month's net charge so an
      // overpaid student doesn't re-show as "due" the moment the bill posts.
      await accountingService.autoConsumeAdvance(tx, {
        admissionId: admission.id,
        studentUserId: admission.studentUserId,
        period: billingMonth,
        maxAmount: netCharges,
        actorId,
      });

      // (d) Balanced GL journal entry (charges + discount contra).
      await accountingService.postMonthlyBillingGL(tx, {
        admissionId: admission.id,
        admissionNo: admission.admissionNo,
        studentId: admission.studentUserId,
        studentName,
        charges: chargeLines,
        totalCharges,
        totalDiscounts,
        entryDate,
        actorId,
        billingMonth,
        periodLabel: billingPeriod.label,
      });

      await installmentService.markBilled(
        tx,
        admission,
        draftFromLines(
          billingPeriod,
          chargeLines,
          discountLines.map(({ headKey, label, amount }) => ({ headKey, label, amount })),
          installmentDueDate(billingPeriod.months[0], new Date(admission.admissionDate), params.dueDays),
        ),
      );

      return {
        admissionId: admission.id,
        status: "success" as const,
        amount: netCharges,
      };
    });
  }

  /**
   * Writes a "skipped" audit row. Skips are not atomic with billing because
   * they involve no ledger writes — a standalone insert is enough.
   */
  private async recordSkip(params: {
    admissionId: string;
    studentUserId: string;
    billingMonth: string;
    runAt: Date;
    actorId: string;
    reason: string;
  }): Promise<void> {
    try {
      await monthlyBillingRunRepo.create({
        data: {
          admissionId: params.admissionId,
          studentUserId: params.studentUserId,
          billingMonth: params.billingMonth,
          status: "skipped",
          amount: 0,
          errorMessage: params.reason,
          runAt: params.runAt,
          createdBy: params.actorId,
        },
      });
    } catch (error: any) {
      // P2002 — a "success" row already exists for this month. That's fine;
      // we don't want to clobber a success with a skip. Anything else gets
      // logged but is non-fatal.
      if (error?.code !== "P2002") {
        console.error(
          `[monthly-billing] Failed to record skip for ${params.admissionId}:`,
          error
        );
      }
    }
  }
}

export const monthlyBillingService = new MonthlyBillingService();
export type { MonthlyBillingResult, PerStudentOutcome };
