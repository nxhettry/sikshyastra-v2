import {
  accountingPrisma,
  accountingAdmissionRepo,
  accountingLedgerEntryRepo,
  accountingPaymentAllocationRepo,
  userRepo,
  classRepo,
} from "./accounting.repo";
import { deriveLedgerBalance, roundCurrency } from "./ledger-balance";
import { postOpeningBalanceAdjustmentGL } from "./accounting-helpers";

// Matches the createServiceError/ServiceError convention duplicated locally
// in every feature service file in this codebase rather than importing
// across feature files (see accounting-helpers.ts).
type ServiceError = Error & { statusCode?: number; details?: unknown };
const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const fiscalYearModel = (accountingPrisma as unknown as { fiscalYear: any }).fiscalYear;

export interface CarryForwardItem {
  admissionId: string;
  admissionNo: string;
  studentUserId: string;
  studentName: string;
  className: string | null;
  closingBalance: number;
}

async function loadSourceFiscalYear(sourceFiscalYearId: string) {
  const source = await fiscalYearModel.findUnique({ where: { id: sourceFiscalYearId } });
  if (!source) throw createServiceError("Fiscal year not found", 404);
  if (source.status !== "closed") {
    throw createServiceError(
      "Fiscal year must be closed before its balances can be carried forward",
      409,
    );
  }
  return source;
}

async function loadTargetFiscalYear(sourceFiscalYearId: string) {
  const target = await fiscalYearModel.findFirst({ where: { isCurrent: true } });
  if (!target) {
    throw createServiceError(
      "No current fiscal year is set. A platform admin must set one before balances can be carried forward.",
      409,
    );
  }
  if (target.id === sourceFiscalYearId) {
    throw createServiceError(
      "The current fiscal year cannot be the same as the year being carried forward",
      409,
    );
  }
  return target;
}

/**
 * Computes each admission's ledger balance as of `cutoffDate` (inclusive) —
 * NOT the live `AccountingAdmission.currentBalance`, since activity may
 * already have been posted into the new fiscal year by the time this runs
 * (carry-forward is a deliberate, separate step from close(), run whenever a
 * platform admin gets to it). Batched: 2 queries for the whole school, not
 * one per admission.
 */
async function computeClosingBalances(cutoffDate: Date): Promise<Map<string, number>> {
  const [entries, allocations] = await Promise.all([
    accountingLedgerEntryRepo.findMany({
      where: { entryDate: { lte: cutoffDate } },
      select: { admissionId: true, entryType: true, amount: true, period: true, metadata: true },
    }),
    accountingPaymentAllocationRepo.findMany({
      where: { paymentEntry: { entryDate: { lte: cutoffDate } } },
      select: { admissionId: true, period: true, amount: true },
    }),
  ]);

  const entriesByAdmission = new Map<string, any[]>();
  for (const entry of entries) {
    const list = entriesByAdmission.get(entry.admissionId) ?? [];
    list.push(entry);
    entriesByAdmission.set(entry.admissionId, list);
  }

  const allocationsByAdmission = new Map<string, any[]>();
  for (const allocation of allocations) {
    const list = allocationsByAdmission.get(allocation.admissionId) ?? [];
    list.push(allocation);
    allocationsByAdmission.set(allocation.admissionId, list);
  }

  const balances = new Map<string, number>();
  for (const admissionId of entriesByAdmission.keys()) {
    const derived = deriveLedgerBalance({
      entries: (entriesByAdmission.get(admissionId) ?? []).map((e: any) => ({
        entryType: e.entryType,
        amount: e.amount,
        period: e.period,
        metadata: e.metadata,
      })),
      allocations: (allocationsByAdmission.get(admissionId) ?? []).map((a: any) => ({
        period: a.period,
        amount: a.amount,
      })),
    });
    balances.set(admissionId, roundCurrency(derived.currentBalance));
  }

  return balances;
}

async function buildCarryForwardItems(cutoffDate: Date): Promise<{ items: CarryForwardItem[]; totalAmount: number }> {
  const balances = await computeClosingBalances(cutoffDate);
  const nonZeroAdmissionIds = [...balances.entries()]
    .filter(([, balance]) => balance !== 0)
    .map(([admissionId]) => admissionId);

  if (nonZeroAdmissionIds.length === 0) {
    return { items: [], totalAmount: 0 };
  }

  const admissions = await accountingAdmissionRepo.findMany({
    where: { id: { in: nonZeroAdmissionIds } },
    select: { id: true, admissionNo: true, studentUserId: true, classId: true },
  });

  const studentIds = [...new Set(admissions.map((a: any) => a.studentUserId))];
  const classIds = [...new Set(admissions.map((a: any) => a.classId))];

  const [students, classes] = await Promise.all([
    userRepo.findMany({ where: { id: { in: studentIds } }, select: { id: true, fullname: true } }),
    classRepo.findMany({ where: { id: { in: classIds } }, select: { id: true, name: true } }),
  ]);

  const studentMap = new Map(students.map((s: any) => [s.id, s.fullname]));
  const classMap = new Map(classes.map((c: any) => [c.id, c.name]));

  let totalAmount = 0;
  const items: CarryForwardItem[] = admissions.map((admission: any) => {
    const closingBalance = balances.get(admission.id) ?? 0;
    totalAmount = roundCurrency(totalAmount + closingBalance);
    return {
      admissionId: admission.id,
      admissionNo: admission.admissionNo,
      studentUserId: admission.studentUserId,
      studentName: studentMap.get(admission.studentUserId) ?? "Unknown",
      className: classMap.get(admission.classId) ?? null,
      closingBalance,
    };
  });

  items.sort((a, b) => a.studentName.localeCompare(b.studentName));

  return { items, totalAmount };
}

export async function previewCarryForward(sourceFiscalYearId: string) {
  const source = await loadSourceFiscalYear(sourceFiscalYearId);
  const target = await loadTargetFiscalYear(sourceFiscalYearId);

  const { items, totalAmount } = await buildCarryForwardItems(source.endDate);

  return {
    sourceFiscalYear: { id: source.id, title: source.title },
    targetFiscalYear: { id: target.id, title: target.title },
    items,
    totalStudents: items.length,
    totalAmount,
  };
}

export async function applyCarryForward(sourceFiscalYearId: string, actorId: string) {
  const source = await loadSourceFiscalYear(sourceFiscalYearId);
  if (source.balancesCarriedForwardAt) {
    throw createServiceError("Balances have already been carried forward for this fiscal year", 409);
  }
  const target = await loadTargetFiscalYear(sourceFiscalYearId);

  const { items, totalAmount } = await buildCarryForwardItems(source.endDate);

  await accountingPrisma.$transaction(async (tx: any) => {
    for (const item of items) {
      const admission = await tx.accountingAdmission.findUnique({
        where: { id: item.admissionId },
        select: { classId: true, sectionId: true, batchId: true, academicYear: true },
      });

      await tx.accountingLedgerEntry.create({
        data: {
          admissionId: item.admissionId,
          studentUserId: item.studentUserId,
          classId: admission.classId,
          sectionId: admission.sectionId ?? null,
          batchId: admission.batchId ?? null,
          academicYear: admission.academicYear,
          fiscalYearId: target.id,
          entryType: "fiscal_year_carry_forward",
          headKey: "fiscal_year_carry_forward",
          description: `Balance brought forward from ${source.title}`,
          amount: item.closingBalance,
          runningBalance: item.closingBalance,
          period: null,
          entryDate: target.startDate,
          createdBy: actorId,
        },
      });

      // A signed delta relative to an implicit zero opening balance in the
      // new fiscal year — correctly directs the DR/CR sides for both an
      // outstanding due (positive) and a carried-forward credit (negative,
      // e.g. an overpayment), unlike postOpeningBalanceGL which only ever
      // assumed a positive migrated due.
      await postOpeningBalanceAdjustmentGL(tx, {
        admissionId: item.admissionId,
        admissionNo: item.admissionNo,
        studentId: item.studentUserId,
        studentName: item.studentName,
        delta: item.closingBalance,
        entryDate: target.startDate,
        actorId,
        sourceType: "fiscal_year_carry_forward",
        memo: `Balance carried forward — ${item.studentName}`,
        narration: `Carried forward from fiscal year ${source.title} on close`,
      });
    }

    await tx.fiscalYear.update({
      where: { id: source.id },
      data: { balancesCarriedForwardAt: new Date(), balancesCarriedForwardBy: actorId },
    });
  });

  return {
    carriedCount: items.length,
    totalAmount,
    sourceFiscalYearId: source.id,
    targetFiscalYearId: target.id,
  };
}
