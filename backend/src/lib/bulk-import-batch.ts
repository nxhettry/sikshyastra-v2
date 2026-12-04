import { createHash } from "crypto";
import prisma from "./prisma";
import { getCurrentSchoolId } from "./tenant-context";

// Generic resumable-batch tracking shared by every bulk-import flow backed by
// the StudentBulkImportBatch/StudentBulkImportRow tables (currently the
// direct-admission bulk import and the bulk outstanding-balance upload — see
// accounting.bulk-admission.service.ts and accounting-balance-adjustment.service.ts).
// A batch is identified by (mode, contentHash) so re-submitting the exact
// same file resumes the same batch instead of starting a duplicate one, and
// rows already marked "success" are never reprocessed on resume.

const studentBulkImportBatchRepo = (prisma as any).studentBulkImportBatch;
const studentBulkImportRowRepo = (prisma as any).studentBulkImportRow;

export type ServiceError = Error & { statusCode?: number; details?: unknown };
export const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

/** Deterministic content hash of a row set, independent of key order or incidental whitespace. */
export const hashBulkImportRows = (rows: Array<{ rowNumber: number } & Record<string, unknown>>): string => {
  const normalized = rows
    .map((row) => {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(row).sort()) {
        const value = row[key];
        sorted[key] = typeof value === "string" ? value.trim() : value;
      }
      return sorted;
    })
    .sort((a, b) => (a.rowNumber as number) - (b.rowNumber as number));
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
};

export async function getOrCreateImportBatch(
  mode: string,
  contentHash: string,
  totalRows: number,
  actorId: string,
) {
  const existing = await studentBulkImportBatchRepo.findFirst({ where: { contentHash, mode } });
  if (existing) return existing;

  try {
    return await studentBulkImportBatchRepo.create({
      data: { mode, contentHash, status: "running", totalRows, createdBy: actorId },
    });
  } catch (error: any) {
    // Two concurrent commits of the exact same file raced the unique
    // (schoolId, contentHash) constraint — whichever created it first wins,
    // this call just adopts that row instead of failing the request.
    if (error?.code === "P2002") {
      const raced = await studentBulkImportBatchRepo.findFirst({ where: { contentHash, mode } });
      if (raced) return raced;
    }
    throw error;
  }
}

export async function getSucceededRowNumbers(batchId: string): Promise<Set<number>> {
  const existingRows = await studentBulkImportRowRepo.findMany({
    where: { batchId },
    select: { rowNumber: true, status: true },
  });
  return new Set(
    (existingRows as Array<{ rowNumber: number; status: string }>)
      .filter((r) => r.status === "success")
      .map((r) => r.rowNumber),
  );
}

export async function upsertImportRowSuccess(
  batchId: string,
  rowNumber: number,
  data: { studentUserId?: string; admissionId?: string },
) {
  await studentBulkImportRowRepo.upsert({
    where: {
      schoolId_batchId_rowNumber: { schoolId: getCurrentSchoolId(), batchId, rowNumber },
    },
    update: { status: "success", errorMessage: null, ...data },
    create: { batchId, rowNumber, status: "success", ...data },
  });
}

export async function recordImportRowFailure(batchId: string, rowNumber: number, message: string) {
  await studentBulkImportRowRepo.upsert({
    where: {
      schoolId_batchId_rowNumber: { schoolId: getCurrentSchoolId(), batchId, rowNumber },
    },
    update: { status: "failed", errorMessage: message.slice(0, 500) },
    create: { batchId, rowNumber, status: "failed", errorMessage: message.slice(0, 500) },
  });
}

export async function buildImportCommitResponse(
  batchId: string,
  processed: number,
  pageOutcomes: Array<{ rowNumber: number; status: "success" | "failed"; error?: string }>,
) {
  const [batch, rows] = await Promise.all([
    studentBulkImportBatchRepo.findUniqueOrThrow({ where: { id: batchId } }),
    studentBulkImportRowRepo.findMany({ where: { batchId } }),
  ]);

  const succeeded = (rows as Array<{ status: string }>).filter((r) => r.status === "success").length;
  const failed = (rows as Array<{ status: string }>).filter((r) => r.status === "failed").length;
  const remaining = Math.max(0, batch.totalRows - rows.length);
  const isComplete = remaining === 0;

  await studentBulkImportBatchRepo.update({
    where: { id: batchId },
    data: {
      succeeded,
      failed,
      status: isComplete ? (failed > 0 ? "failed_partial" : "completed") : "running",
      completedAt: isComplete ? new Date() : null,
    },
  });

  return { batchId, processed, remaining, succeeded, failed, outcomes: pageOutcomes };
}

export async function getImportBatchOrThrow(batchId: string) {
  const batch = await studentBulkImportBatchRepo.findUnique({ where: { id: batchId } });
  if (!batch) throw createServiceError("Import batch not found", 404);
  return batch;
}
