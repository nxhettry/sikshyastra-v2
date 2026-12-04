import bcrypt from "bcryptjs";
import { accountingPrisma } from "./accounting.repo";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { BulkDirectAdmissionRowInput } from "./accounting.dto";
import { installmentService } from "./installment.service";
import {
  buildDefaultPassword,
  computeMissingHierarchyDiff,
  computeWithinFileDuplicateCounts,
  hasMissingHierarchy,
  loadStudentBulkContext,
  validateStudentCoreFields,
  type BulkFieldError,
  type MissingHierarchyDiff,
} from "../../lib/student-bulk-shared";
import {
  buildImportCommitResponse,
  getImportBatchOrThrow,
  getOrCreateImportBatch,
  getSucceededRowNumbers,
  hashBulkImportRows,
  recordImportRowFailure,
} from "../../lib/bulk-import-batch";
import {
  buildLedgerFromLines,
  ensureBatch,
  ensureClassAndSection,
  generateAdmissionNo,
  generateUniqueUsername,
  postOpeningBalanceGL,
} from "./accounting-helpers";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";
import { OPENING_BALANCE_PERIOD } from "./ledger-balance";

const BULK_IMPORT_MODE = "direct_admission";

// Bulk "Direct Admission / Existing Students" import: for schools onboarding
// an already-running student body with real current balances. Unlike the
// student-records bulk upload (which only ever creates pending-admission
// MIS records), this creates an immediately-ACTIVE, enrolled, billed
// student — an AccountingAdmission plus a lump-sum "opening balance" GL
// posting for whatever the school says is still owed — so it lives in the
// accounting feature and reuses the admission-building blocks from
// accounting-helpers.ts rather than accounting.service.ts's fee-rule-based
// createAdmission (an opening balance has no fee-head breakdown to itemize).

export type ServiceError = Error & { statusCode?: number; details?: unknown };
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

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

interface ValidDirectAdmissionRow {
  rowNumber: number;
  fullname: string;
  phone: string;
  email: string | null;
  address: string | null;
  usernameOverride: string | null;
  passwordOverride: string | null;
  classId: string;
  sectionId: string | null;
  batchId: string;
  academicYear: string;
  admissionDate: Date;
  outstandingBalance: number;
  profile: {
    admissionNumber?: string;
    rollNumber?: string;
    dateOfBirth: Date | null;
    gender: string | null;
    bloodGroup?: string;
    nationality?: string;
    religion?: string;
    casteEthnicity: string | null;
    motherTongue?: string;
    disabilityType: string | null;
    scholarshipType: string | null;
    province?: string;
    district?: string;
    municipality?: string;
    wardNumber: number | null;
    identificationNumber?: string;
    previousSchool?: string;
    medicalNotes?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    emergencyContactRelation?: string;
    notes?: string;
  };
}

export interface BulkDirectAdmissionRowResult {
  rowNumber: number;
  valid: boolean;
  errors: BulkFieldError[];
  preview: Record<string, string | null>;
}

const parseYmdDate = (value: string): Date | null => {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

class AccountingBulkAdmissionService {
  async validateBulkDirectAdmissions(rows: BulkDirectAdmissionRowInput[]) {
    const ctx = await loadStudentBulkContext(accountingPrisma, rows);
    const duplicateCounts = computeWithinFileDuplicateCounts(rows);
    const missingHierarchy: MissingHierarchyDiff = computeMissingHierarchyDiff(ctx, rows);

    const results: BulkDirectAdmissionRowResult[] = [];
    const validRows: ValidDirectAdmissionRow[] = [];

    for (const row of rows) {
      const { errors, resolved } = validateStudentCoreFields(ctx, row, duplicateCounts);

      // Both fields are optional: a blank admission date defaults to the
      // first day of the row's own academic year (resolved above), and a
      // blank outstanding balance defaults to 0 — the school can fill in the
      // real migrated balance later via the single-student portal or the
      // bulk outstanding-balance upload (accounting-balance-adjustment.service.ts)
      // instead of being forced to know it at import time.
      let admissionDate: Date | null = null;
      if (!row.admissionDate) {
        const yearStart = resolved.academicYearTitle
          ? ctx.yearStartDateByTitle.get(resolved.academicYearTitle)
          : undefined;
        admissionDate = yearStart ?? null;
      } else {
        const parsed = parseYmdDate(row.admissionDate);
        if (!parsed) {
          errors.push({
            field: "admissionDate",
            message: "Admission date must be a valid YYYY-MM-DD date",
          });
        } else if (parsed.getTime() > Date.now()) {
          errors.push({ field: "admissionDate", message: "Admission date cannot be in the future" });
        } else {
          admissionDate = parsed;
        }
      }

      let outstandingBalance: number | null = null;
      if (!row.outstandingBalance) {
        outstandingBalance = 0;
      } else {
        const parsed = Number(row.outstandingBalance);
        if (!Number.isFinite(parsed) || parsed < 0) {
          errors.push({
            field: "outstandingBalance",
            message: "Outstanding balance must be a non-negative number",
          });
        } else {
          outstandingBalance = Math.round((parsed + Number.EPSILON) * 100) / 100;
        }
      }

      const preview: Record<string, string | null> = {
        fullname: resolved.fullname,
        phone: resolved.phone,
        academicYear: row.academicYear ?? null,
        className: row.className ?? null,
        sectionName: row.sectionName ?? null,
        batchName: row.batchName ?? null,
        admissionDate: row.admissionDate ?? null,
        outstandingBalance: row.outstandingBalance ?? null,
      };

      const valid = errors.length === 0;
      results.push({ rowNumber: row.rowNumber, valid, errors, preview });

      if (valid) {
        validRows.push({
          rowNumber: row.rowNumber,
          fullname: resolved.fullname!,
          phone: resolved.phone!,
          email: resolved.email,
          address: row.address ?? null,
          usernameOverride: row.username ?? null,
          passwordOverride: row.password ?? null,
          classId: resolved.classId!,
          sectionId: resolved.sectionId,
          batchId: resolved.batchId!,
          academicYear: resolved.academicYearTitle!,
          admissionDate: admissionDate!,
          outstandingBalance: outstandingBalance!,
          profile: {
            admissionNumber: row.admissionNumber,
            rollNumber: row.rollNumber,
            dateOfBirth: resolved.dateOfBirth,
            gender: resolved.gender,
            bloodGroup: row.bloodGroup,
            nationality: row.nationality,
            religion: row.religion,
            casteEthnicity: resolved.caste,
            motherTongue: row.motherTongue,
            disabilityType: resolved.disability,
            scholarshipType: resolved.scholarship,
            province: row.province,
            district: row.district,
            municipality: row.municipality,
            wardNumber: resolved.wardNumber,
            identificationNumber: row.identificationNumber,
            previousSchool: row.previousSchool,
            medicalNotes: row.medicalNotes,
            emergencyContactName: row.emergencyContactName,
            emergencyContactPhone: row.emergencyContactPhone,
            emergencyContactRelation: row.emergencyContactRelation,
            notes: row.notes,
          },
        });
      }
    }

    const summary = {
      total: rows.length,
      valid: validRows.length,
      invalid: rows.length - validRows.length,
    };

    return { results, validRows, summary, missingHierarchy };
  }

  async commitBulkDirectAdmissions(
    rows: BulkDirectAdmissionRowInput[],
    actorId: string,
    opts: { cursor: number; pageSize: number },
  ) {
    // contentHash/batch lookup happens BEFORE validation, and only rows not
    // already marked "success" for this exact batch get re-validated below.
    // This matters: a row that succeeded on a prior call now has a real User
    // with that phone/email in the DB, so re-validating it would always fail
    // "already registered" — that's the correct signal for a genuinely
    // different file reusing the same phone, but it must never block a
    // resume/retry of THIS batch's own already-succeeded rows.
    const contentHash = hashBulkImportRows(rows);
    const batch = await getOrCreateImportBatch(BULK_IMPORT_MODE, contentHash, rows.length, actorId);

    if (batch.status === "completed") {
      return buildImportCommitResponse(batch.id, 0, []);
    }

    const succeededSet = await getSucceededRowNumbers(batch.id);
    const rowsToValidate = rows.filter((r) => !succeededSet.has(r.rowNumber));
    const { validRows, missingHierarchy, summary } =
      await this.validateBulkDirectAdmissions(rowsToValidate);

    if (summary.invalid > 0) {
      throw createServiceError(
        "Some rows failed validation. Fix them and re-upload.",
        422,
        { summary },
      );
    }
    if (hasMissingHierarchy(missingHierarchy)) {
      throw createServiceError(
        "This upload references an academic year, batch, class or section that doesn't exist yet. Resolve them and re-validate before importing.",
        422,
        { missingHierarchy },
      );
    }

    const pending = validRows.slice(opts.cursor, opts.cursor + opts.pageSize);

    const outcomes: Array<{
      rowNumber: number;
      status: "success" | "failed";
      studentUserId?: string;
      admissionId?: string;
      username?: string;
      password?: string;
      autoGenerated?: boolean;
      error?: string;
    }> = [];

    // Sequential, not Promise.all'd: generateAdmissionNo probes candidates in
    // a read-then-write loop that isn't safe under concurrent execution (a
    // latent race shared with the single-admission createAdmission flow) —
    // running the whole per-row pipeline sequentially sidesteps it entirely.
    for (const row of pending) {
      try {
        const result = await accountingPrisma.$transaction(
          (tx: any) => this.createDirectAdmissionForRow(tx, row, actorId, batch.id),
          { maxWait: 5000, timeout: 15000 },
        );
        outcomes.push({ rowNumber: row.rowNumber, status: "success", ...result });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await recordImportRowFailure(batch.id, row.rowNumber, message);
        outcomes.push({ rowNumber: row.rowNumber, status: "failed", error: message });
      }
    }

    await installmentService.rebuildQuietly(
      outcomes.flatMap((o) => (o.status === "success" && o.admissionId ? [o.admissionId] : [])),
    );
    return buildImportCommitResponse(batch.id, outcomes.length, outcomes);
  }

  async getImportBatchStatus(batchId: string) {
    await getImportBatchOrThrow(batchId);
    return buildImportCommitResponse(batchId, 0, []);
  }

  private async createDirectAdmissionForRow(
    tx: any,
    row: ValidDirectAdmissionRow,
    actorId: string,
    batchId: string,
  ) {
    await ensureClassAndSection(row.classId, row.sectionId ?? undefined, tx);
    await ensureBatch(row.batchId, tx);

    const username = row.usernameOverride || (await generateUniqueUsername(row.fullname, tx));
    const plainPassword = row.passwordOverride || buildDefaultPassword(row.phone);
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const student = await tx.user.create({
      data: {
        fullname: row.fullname,
        username,
        password: passwordHash,
        phone: row.phone,
        email: row.email,
        address: row.address,
        role: "student",
        isActive: true,
      },
    });

    const admissionNo = await generateAdmissionNo(tx);

    const admission = await tx.accountingAdmission.create({
      data: {
        studentUserId: student.id,
        classId: row.classId,
        sectionId: row.sectionId,
        batchId: row.batchId,
        academicYear: row.academicYear,
        admissionNo,
        admissionDate: row.admissionDate,
        admissionFee: 0,
        totalCharges: row.outstandingBalance,
        totalDiscounts: 0,
        totalPaid: 0,
        currentBalance: row.outstandingBalance,
        documents: [],
        status: "active",
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    // A zero-balance row still gets the AccountingAdmission above (that's
    // what makes the student visible to future monthly billing runs) — only
    // the ledger entry and GL posting are skipped when there's nothing owed.
    if (row.outstandingBalance > 0) {
      const chargeResult = buildLedgerFromLines(
        [
          {
            headKey: "opening_balance",
            label: "Opening balance (migrated)",
            amount: row.outstandingBalance,
          },
        ],
        "charge",
        0,
      );

      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      for (const entry of chargeResult.entries) {
        await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: student.id,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: entry.entryType,
            headKey: entry.headKey,
            description: entry.description,
            amount: entry.amount,
            runningBalance: entry.runningBalance,
            period: OPENING_BALANCE_PERIOD,
            entryDate: admission.admissionDate,
            createdBy: actorId,
            fiscalYearId,
          },
        });
      }

      await postOpeningBalanceGL(tx, {
        admissionId: admission.id,
        admissionNo,
        studentId: student.id,
        studentName: student.fullname,
        amount: row.outstandingBalance,
        entryDate: admission.admissionDate,
        actorId,
      });
    }

    const studentProfile = await tx.studentProfile.create({
      data: {
        userId: student.id,
        admissionNumber: row.profile.admissionNumber || admissionNo,
        rollNumber: row.profile.rollNumber,
        dateOfBirth: row.profile.dateOfBirth,
        gender: row.profile.gender,
        bloodGroup: row.profile.bloodGroup,
        nationality: row.profile.nationality,
        religion: row.profile.religion,
        casteEthnicity: row.profile.casteEthnicity ?? undefined,
        motherTongue: row.profile.motherTongue,
        disabilityType: row.profile.disabilityType ?? undefined,
        hasEcdExperience: false,
        scholarshipType: row.profile.scholarshipType ?? undefined,
        province: row.profile.province,
        district: row.profile.district,
        municipality: row.profile.municipality,
        wardNumber: row.profile.wardNumber,
        identificationNumber: row.profile.identificationNumber,
        previousSchool: row.profile.previousSchool,
        academicYear: row.academicYear,
        classId: row.classId,
        sectionId: row.sectionId,
        batchId: row.batchId,
        admissionDate: row.admissionDate,
        joinedOn: row.admissionDate,
        // Upper-cased to match the MIS contract (student-records.service.ts
        // mapStudentStatusToDb) — see accounting.service.ts createAdmission.
        status: "ACTIVE",
        medicalNotes: row.profile.medicalNotes,
        allergies: [],
        medications: [],
        emergencyContactName: row.profile.emergencyContactName,
        emergencyContactPhone: row.profile.emergencyContactPhone,
        emergencyContactRelation: row.profile.emergencyContactRelation,
        notes: row.profile.notes,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    await tx.studentTimelineEntry.create({
      data: {
        studentId: studentProfile.id,
        title: `Admission — ${admissionNo}`,
        description: `Migrated as an existing student with opening balance ${row.outstandingBalance} via bulk direct-admission import.`,
        entryType: "admission",
        category: "academic",
        priority: "normal",
        occurredAt: row.admissionDate,
        visibleToGuardian: true,
        metadata: {
          admissionId: admission.id,
          admissionNo,
          classId: admission.classId,
          sectionId: admission.sectionId || null,
          batchId: admission.batchId || null,
          academicYear: admission.academicYear,
          source: "bulk_direct_admission",
        },
        createdBy: actorId,
      },
    });

    await tx.studentBulkImportRow.upsert({
      where: {
        schoolId_batchId_rowNumber: {
          schoolId: getCurrentSchoolId(),
          batchId,
          rowNumber: row.rowNumber,
        },
      },
      update: {
        status: "success",
        errorMessage: null,
        studentUserId: student.id,
        admissionId: admission.id,
      },
      create: {
        batchId,
        rowNumber: row.rowNumber,
        status: "success",
        studentUserId: student.id,
        admissionId: admission.id,
      },
    });

    return {
      studentUserId: student.id as string,
      admissionId: admission.id as string,
      username: username as string,
      password: plainPassword as string,
      autoGenerated: !row.passwordOverride,
    };
  }
}

export { createServiceError };
export const accountingBulkAdmissionService = new AccountingBulkAdmissionService();
