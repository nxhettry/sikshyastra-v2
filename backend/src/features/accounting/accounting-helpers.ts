import { accountingPrisma } from "./accounting.repo";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { nextVoucherNumber } from "../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import { roundCurrency } from "./ledger-balance";

// Matches the createServiceError/ServiceError convention duplicated locally
// in every feature service file in this codebase (accounting.service.ts,
// class.service.ts, academic-year.service.ts, ...) rather than importing
// across feature files.
type ServiceError = Error & { statusCode?: number; details?: unknown };
const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

// Pure, dbClient-scoped helpers shared by AccountingService (single admission)
// and accounting.bulk-admission.service.ts (bulk direct-admission import).
// Extracted so the bulk path can reuse the exact same admission-building
// blocks without duplicating them or reaching into AccountingService's
// private methods.

export const GL_CODE_STUDENT_RECEIVABLE = "1131";
export const GL_CODE_OPENING_BALANCE_EQUITY = "3300";

export async function ensureClassAndSection(
  classId: string,
  sectionId?: string,
  dbClient: any = accountingPrisma,
) {
  const classDoc = await dbClient.class.findUnique({ where: { id: classId } });
  if (!classDoc) {
    throw createServiceError("Class not found", 404);
  }

  let sectionDoc: any = null;
  if (sectionId) {
    sectionDoc = await dbClient.class.findUnique({ where: { id: sectionId } });
    if (!sectionDoc) {
      throw createServiceError("Section not found", 404);
    }
    if (sectionDoc.parentClass !== classId) {
      throw createServiceError(
        "Section does not belong to the selected class",
        400,
      );
    }
  }

  return { classDoc, sectionDoc };
}

// A Batch is a permanent admission cohort: its `academicYear` records the
// year it was ADMITTED, and it keeps that value for life while moving up a
// level each year. Comparing it against an operation's target academic year
// (which this used to do) is therefore wrong in every case — it rejected
// promoting a cohort into its second year, billing it in any later year, and
// admitting a lateral-entry student into an already-running batch. Which
// level a batch occupies in a given term is BatchPlacement's job; that a
// class belongs to the batch's course is enforced separately by
// EnrollmentService.assertClassBelongsToBatchCourse.
export async function ensureBatch(batchId: string, dbClient: any = accountingPrisma) {
  const batchDoc = await dbClient.batch.findUnique({ where: { id: batchId } });
  if (!batchDoc) {
    throw createServiceError("Batch not found", 404);
  }
  if (batchDoc.isActive === false) {
    throw createServiceError("This batch is inactive", 409);
  }
  return batchDoc;
}

export async function generateAdmissionNo(dbClient: any = accountingPrisma) {
  const year = new Date().getFullYear();
  const count = await dbClient.accountingAdmission.count();
  let seq = count + 1;

  // Skip over any numbers that are already taken (handles gaps and concurrent inserts).
  while (true) {
    const candidate = `ADM-${year}-${String(seq).padStart(5, "0")}`;
    const exists = await dbClient.accountingAdmission.findFirst({
      where: { admissionNo: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    seq += 1;
  }
}

export async function generateUniqueUsername(
  fullname: string,
  dbClient: any = accountingPrisma,
) {
  const normalized =
    fullname
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 20) || "student";
  let suffix = 0;

  while (suffix < 9999) {
    const candidate = suffix === 0 ? normalized : `${normalized}${suffix}`;
    const existing = await dbClient.user.findFirst({
      where: { username: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    suffix += 1;
  }

  return `${normalized}${Date.now().toString().slice(-4)}`;
}

export interface LedgerChargeLine {
  headKey: string;
  label: string;
  amount: number;
}

export function buildLedgerFromLines(
  lines: LedgerChargeLine[],
  entryType: "charge" | "discount",
  openingBalance: number,
) {
  let runningBalance = openingBalance;

  const entries = lines.map((line) => {
    const amount = roundCurrency(line.amount);
    runningBalance =
      entryType === "charge"
        ? roundCurrency(runningBalance + amount)
        : roundCurrency(runningBalance - amount);

    return {
      entryType,
      headKey: line.headKey,
      description: line.label,
      amount,
      runningBalance,
    };
  });

  return { entries, runningBalance };
}

export async function resolveGLAccountByCode(
  tx: any,
  code: string,
): Promise<{ id: string; name: string } | null> {
  return tx.account.findFirst({
    where: { code, isActive: true },
    select: { id: true, name: true },
  });
}

export function generateGLVoucherNumber(
  tx: any,
  voucherType: string,
): Promise<string> {
  return nextVoucherNumber(tx, getCurrentSchoolId(), voucherType);
}

/**
 * Posts the balancing JV for a migrated student's opening balance:
 * DR Student Fees Receivable (1131) / CR Opening Balance Equity (3300).
 * Deliberately separate from createAdmissionGLEntries — an opening balance is
 * historical, already-earned revenue, not this period's income, so it must
 * never credit a fee-income account (that would overstate current P&L).
 * Silently no-ops (returns null) if the chart of accounts isn't seeded yet,
 * matching the existing convention in createAdmissionGLEntries.
 */
export async function postOpeningBalanceGL(
  tx: any,
  params: {
    admissionId: string;
    admissionNo: string;
    studentId: string;
    studentName: string;
    amount: number;
    entryDate: Date;
    actorId: string;
  },
): Promise<string | null> {
  const arAccount = await resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
  const equityAccount = await resolveGLAccountByCode(
    tx,
    GL_CODE_OPENING_BALANCE_EQUITY,
  );
  if (!arAccount || !equityAccount) return null;

  const voucherNumber = await generateGLVoucherNumber(tx, "JV");
  const fiscalYearId = await resolveCurrentFiscalYearId(tx);
  const entry = await tx.journalEntry.create({
    data: {
      voucherNumber,
      voucherType: "JV",
      date: params.entryDate,
      memo: `Opening balance — ${params.studentName}`,
      narration: `Migrated opening balance on admission ${params.admissionNo}`,
      reference: params.admissionNo,
      sourceType: "bulk_direct_admission",
      sourceId: params.admissionId,
      isPosted: true,
      createdById: params.actorId,
      fiscalYearId,
      lines: {
        create: [
          {
            accountId: arAccount.id,
            debit: params.amount,
            credit: 0,
            description: `Opening balance — ${params.admissionNo}`,
            partyType: "STUDENT",
            partyId: params.studentId,
            partyLabel: params.studentName,
          },
          {
            accountId: equityAccount.id,
            debit: 0,
            credit: params.amount,
            description: `Opening balance equity — ${params.admissionNo}`,
          },
        ],
      },
    },
  });

  return entry.id;
}

/**
 * Posts the correcting JV for an opening-balance ADJUSTMENT (single-student
 * "set outstanding balance" portal, or the bulk-by-class balance upload) —
 * as opposed to postOpeningBalanceGL above, which only ever posts the
 * original positive migration amount at admission time.
 *
 * `delta` is signed (newRecordedAmount − previouslyRecordedAmount):
 *   delta > 0 → DR Student Receivable / CR Opening Balance Equity (same
 *               direction as the original migration posting).
 *   delta < 0 → the reverse (the recorded balance was corrected downward).
 *   delta = 0 → no-op, returns null without touching the ledger/GL at all,
 *               so re-uploading an unchanged row is always safe.
 */
export async function postOpeningBalanceAdjustmentGL(
  tx: any,
  params: {
    admissionId: string;
    admissionNo: string;
    studentId: string;
    studentName: string;
    delta: number;
    entryDate: Date;
    actorId: string;
    sourceType: string;
    memo?: string;
    narration?: string;
  },
): Promise<string | null> {
  if (params.delta === 0) return null;

  const arAccount = await resolveGLAccountByCode(tx, GL_CODE_STUDENT_RECEIVABLE);
  const equityAccount = await resolveGLAccountByCode(
    tx,
    GL_CODE_OPENING_BALANCE_EQUITY,
  );
  if (!arAccount || !equityAccount) return null;

  const amount = roundCurrency(Math.abs(params.delta));
  const increasing = params.delta > 0;

  const voucherNumber = await generateGLVoucherNumber(tx, "JV");
  const fiscalYearId = await resolveCurrentFiscalYearId(tx);
  const entry = await tx.journalEntry.create({
    data: {
      voucherNumber,
      voucherType: "JV",
      date: params.entryDate,
      memo: params.memo ?? `Opening balance adjustment — ${params.studentName}`,
      narration:
        params.narration ??
        `${increasing ? "Increased" : "Reduced"} opening balance on admission ${params.admissionNo} by ${amount}`,
      reference: params.admissionNo,
      sourceType: params.sourceType,
      sourceId: params.admissionId,
      isPosted: true,
      createdById: params.actorId,
      fiscalYearId,
      lines: {
        create: increasing
          ? [
              {
                accountId: arAccount.id,
                debit: amount,
                credit: 0,
                description: `Opening balance adjustment — ${params.admissionNo}`,
                partyType: "STUDENT",
                partyId: params.studentId,
                partyLabel: params.studentName,
              },
              {
                accountId: equityAccount.id,
                debit: 0,
                credit: amount,
                description: `Opening balance equity adjustment — ${params.admissionNo}`,
              },
            ]
          : [
              {
                accountId: equityAccount.id,
                debit: amount,
                credit: 0,
                description: `Opening balance equity adjustment — ${params.admissionNo}`,
              },
              {
                accountId: arAccount.id,
                debit: 0,
                credit: amount,
                description: `Opening balance adjustment — ${params.admissionNo}`,
                partyType: "STUDENT",
                partyId: params.studentId,
                partyLabel: params.studentName,
              },
            ],
      },
    },
  });

  return entry.id;
}
