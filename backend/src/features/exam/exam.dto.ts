import { z } from "zod";

const uuidField = z.string().trim().min(1, "Invalid identifier");

// Schedule cells the admin marks as a day off carry this sentinel subjectId.
export const HOLIDAY_SUBJECT_ID = "__HOLIDAY__";

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

const isoDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date string");

export const resultEntryStatusSchema = z.enum([
  "Draft",
  "PendingReview",
  "Submitted",
  "Published",
  "Locked",
]);

export const examScheduleEntrySchema = z.object({
  classSectionId: uuidField,
  examDate: isoDateString,
  subjectId: uuidField.nullable().optional(),
  startTime: z.string().trim().max(20).optional().nullable(),
  endTime: z.string().trim().max(20).optional().nullable(),
  room: z.string().trim().max(50).optional().nullable(),
});

export const examTypeSchema = z.enum([
  "TERMINAL",
  "FINAL",
  "PRE_BOARD",
  "UNIT_TEST",
  "OTHER",
]);

export const createExamSchema = z.object({
  title: z.string().trim().min(1).max(150),
  academicYear: z.string().trim().min(1).max(20),
  examType: examTypeSchema.optional(),
  symbolPrefix: z.string().trim().max(80).optional().nullable(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  description: z.string().trim().max(1000).optional().nullable(),
  classSectionIds: z.array(uuidField).default([]),
  dates: z.array(isoDateString).default([]),
  schedules: z.array(examScheduleEntrySchema).default([]),
  allowEditsAfterFinalize: z.boolean().optional(),
});

export const updateExamSchema = createExamSchema.partial();

export const examFiltersSchema = z.object({
  academicYear: z.string().trim().optional(),
  status: z.enum(["draft", "finalized", "archived"]).optional(),
  search: z.string().trim().optional(),
  // Cap response payload; unbounded by default for back-compat but new callers
  // should always pass an explicit ceiling.
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  finalized: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((value) => {
      if (typeof value === "boolean") return value;
      if (typeof value === "string") return value.toLowerCase() === "true";
      return undefined;
    }),
});

export const examIdParamsSchema = z.object({
  examId: uuidField,
});

export const createRetakeSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  description: z.string().trim().max(1000).optional().nullable(),
  dates: z.array(isoDateString).default([]),
  schedules: z.array(examScheduleEntrySchema).default([]),
  candidates: z.array(z.object({
    studentId: uuidField,
    classSectionId: uuidField,
    subjectIds: z.array(uuidField).min(1),
  })).min(1),
});

export const assignmentIdParamsSchema = z.object({
  assignmentId: uuidField,
});

export const saveDraftSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
});

export const finalizeExamSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  allowEditsAfterFinalize: z.boolean().optional(),
});

export const resultEntryToggleSchema = z.object({
  enabled: z.boolean(),
});

export const examResultAssignmentSchema = z.object({
  classSectionId: uuidField,
  subjectId: uuidField,
  teacherId: uuidField,
  canEditSubmitted: z.boolean().optional(),
});

export const upsertExamAssignmentsSchema = z.object({
  assignments: z.array(examResultAssignmentSchema).min(1),
});

export const updateExamAssignmentSchema = z
  .object({
    teacherId: uuidField.optional(),
    canEditSubmitted: z.boolean().optional(),
  })
  .refine(
    (data) => data.teacherId !== undefined || data.canEditSubmitted !== undefined,
    { message: "Provide at least one field to update" }
  );

export const assignmentStatusSchema = z.object({
  status: resultEntryStatusSchema,
});

export const examResultEntrySchema = z.object({
  studentId: uuidField,
  classSectionId: uuidField,
  subjectId: uuidField,
  marksObtained: z.number().finite().min(0).nullable().optional(),
  fullMarks: z.number().finite().min(0).nullable().optional(),
  passMarks: z.number().finite().min(0).nullable().optional(),
  theoryMarks: z.number().finite().min(0).nullable().optional(),
  practicalMarks: z.number().finite().min(0).nullable().optional(),
  gradePoint: z.number().finite().min(0).nullable().optional(),
  grade: z.string().trim().max(10).nullable().optional(),
  remarks: z.string().trim().max(500).nullable().optional(),
  attendanceStatus: z.string().trim().max(20).nullable().optional(),
  passStatus: z.string().trim().max(20).nullable().optional(),
  isAbsent: z.boolean().optional(),
});

export const upsertExamResultsSchema = z.object({
  results: z.array(examResultEntrySchema).min(1),
  publish: z.boolean().optional(),
});

export const unlockResultsSchema = z.object({
  classSectionId: uuidField,
  subjectId: uuidField,
  reason: z.string().trim().max(280).optional(),
});

export const examResultFiltersSchema = z.object({
  classSectionId: uuidField.optional(),
  studentId: uuidField.optional(),
  subjectId: uuidField.optional(),
});

export const examRoutinesQuerySchema = z.object({
  classSectionId: uuidField.optional(),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type ExamFilters = z.infer<typeof examFiltersSchema>;
export type ExamScheduleEntry = z.infer<typeof examScheduleEntrySchema>;
export type CreateRetakeInput = z.infer<typeof createRetakeSchema>;
export type SaveDraftInput = z.infer<typeof saveDraftSchema>;
export type FinalizeExamInput = z.infer<typeof finalizeExamSchema>;
export type ResultEntryToggleInput = z.infer<typeof resultEntryToggleSchema>;
export type ExamResultAssignmentInput = z.infer<typeof examResultAssignmentSchema>;
export type UpsertExamAssignmentsInput = z.infer<typeof upsertExamAssignmentsSchema>;
export type UpdateExamAssignmentInput = z.infer<typeof updateExamAssignmentSchema>;
export type AssignmentStatusInput = z.infer<typeof assignmentStatusSchema>;
export type ExamResultEntry = z.infer<typeof examResultEntrySchema>;
export type UpsertExamResultsInput = z.infer<typeof upsertExamResultsSchema>;
export type UnlockResultsInput = z.infer<typeof unlockResultsSchema>;
export type ExamResultFilters = z.infer<typeof examResultFiltersSchema>;
export type ExamRoutinesQuery = z.infer<typeof examRoutinesQuerySchema>;
export type ResultEntryStatus = z.infer<typeof resultEntryStatusSchema>;
export type TokenPayload = z.infer<typeof tokenPayloadSchema>;
