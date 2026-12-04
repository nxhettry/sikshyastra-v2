import { z } from "zod";

// The first enrollment a student gets — written once at admission. Every
// later move (promotion, repeat, transfer, leaving) is a separate call that
// closes this row and opens the next one; nothing here is ever edited after
// the fact, only superseded.
export const createEnrollmentSchema = z.object({
  studentUserId: z.string().uuid("Invalid student ID format"),
  batchId: z.string().uuid("Invalid batch ID format"),
  classId: z.string().uuid("Invalid class ID format"),
  sectionId: z.string().uuid("Invalid section ID format").optional(),
  academicYearId: z.string().uuid("Invalid academic year ID format"),
  // Optional: omitted means "the academic year's default term", which for an
  // annual course is its single "Full Year" term. Callers only pass this for
  // semester/trimester courses, or when a rollover targets a specific term.
  termId: z.string().uuid("Invalid term ID format").optional(),
  rollNumber: z.string().trim().max(20).optional(),
  joinType: z.enum(["FRESH", "LATERAL", "TRANSFER", "READMISSION"]).optional(),
  // Set by the rollover engine so every row it writes can be found — and
  // undone — as one run. Never supplied by an end user.
  rolloverRunId: z.string().uuid().optional(),
  promotionBatchId: z.string().uuid().optional(),
});

// Moves a student to a different class/section without it counting as a
// promotion or a leave — e.g. fixing a data-entry mistake, or a mid-year
// section reassignment. Stays within the student's current batch/course.
export const transferEnrollmentSchema = z.object({
  classId: z.string().uuid("Invalid class ID format"),
  sectionId: z.string().uuid("Invalid section ID format").optional(),
  rollNumber: z.string().trim().max(20).optional(),
});

export const withdrawEnrollmentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const studentUserIdParamSchema = z.string().uuid("Invalid student ID format");
export const classIdParamSchema = z.string().uuid("Invalid class ID format");

export type CreateEnrollmentDto = z.infer<typeof createEnrollmentSchema>;
export type TransferEnrollmentDto = z.infer<typeof transferEnrollmentSchema>;
export type WithdrawEnrollmentDto = z.infer<typeof withdrawEnrollmentSchema>;
