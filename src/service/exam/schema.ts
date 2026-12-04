import { z } from "zod";

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date string");

export const examScheduleEntrySchema = z.object({
  classSectionId: z.string().min(1),
  examDate: isoDateString,
  subjectId: z.string().nullable().optional(),
  startTime: z.string().nullable().optional(),
  endTime: z.string().nullable().optional(),
  room: z.string().nullable().optional(),
});

export const resultEntryStatusSchema = z.enum([
  "Draft",
  "PendingReview",
  "Submitted",
  "Published",
  "Locked",
]);

export const examTypeSchema = z.enum(["TERMINAL", "FINAL", "PRE_BOARD", "UNIT_TEST", "OTHER"]);

export const createExamSchema = z.object({
  title: z.string().min(1).max(150),
  academicYear: z.string().min(1).max(20),
  examType: examTypeSchema.optional(),
  symbolPrefix: z.string().max(80).optional().nullable(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  description: z.string().max(1000).optional().nullable(),
  classSectionIds: z.array(z.string()).default([]),
  dates: z.array(isoDateString).default([]),
  schedules: z.array(examScheduleEntrySchema).default([]),
  allowEditsAfterFinalize: z.boolean().optional(),
});

export const updateExamSchema = createExamSchema.partial();

export const examResultEntrySchema = z.object({
  studentId: z.string().min(1),
  classSectionId: z.string().min(1),
  subjectId: z.string().min(1),
  marksObtained: z.number().nullable().optional(),
  fullMarks: z.number().nullable().optional(),
  passMarks: z.number().nullable().optional(),
  theoryMarks: z.number().nullable().optional(),
  practicalMarks: z.number().nullable().optional(),
  gradePoint: z.number().nullable().optional(),
  grade: z.string().nullable().optional(),
  remarks: z.string().nullable().optional(),
  attendanceStatus: z.string().nullable().optional(),
  passStatus: z.string().nullable().optional(),
  isAbsent: z.boolean().optional(),
});

export const examResultAssignmentSchema = z.object({
  classSectionId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherId: z.string().min(1),
  canEditSubmitted: z.boolean().optional(),
});

export const upsertExamAssignmentsSchema = z.object({
  assignments: z.array(examResultAssignmentSchema).min(1),
});

export const updateExamAssignmentSchema = z.object({
  teacherId: z.string().min(1).optional(),
  canEditSubmitted: z.boolean().optional(),
});

export const assignmentStatusSchema = z.object({
  status: resultEntryStatusSchema,
});

export const resultEntryToggleSchema = z.object({
  enabled: z.boolean(),
});

export const upsertExamResultsSchema = z.object({
  results: z.array(examResultEntrySchema).min(1),
  publish: z.boolean().optional(),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type ExamScheduleEntry = z.infer<typeof examScheduleEntrySchema>;
export type ExamResultEntry = z.infer<typeof examResultEntrySchema>;
export type UpsertExamResultsInput = z.infer<typeof upsertExamResultsSchema>;
export type ResultEntryStatus = z.infer<typeof resultEntryStatusSchema>;
export type ExamResultAssignmentInput = z.infer<typeof examResultAssignmentSchema>;
export type UpsertExamAssignmentsInput = z.infer<typeof upsertExamAssignmentsSchema>;
export type UpdateExamAssignmentInput = z.infer<typeof updateExamAssignmentSchema>;
export type AssignmentStatusInput = z.infer<typeof assignmentStatusSchema>;
export type ResultEntryToggleInput = z.infer<typeof resultEntryToggleSchema>;
