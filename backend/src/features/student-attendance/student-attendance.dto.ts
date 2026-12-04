import { z } from "zod";

export const studentAttendanceStatusSchema = z.enum([
  "present",
  "absent",
  "late",
  "halfday",
  "leave",
]);

export const markStudentAttendanceSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  date: z.string().min(1, "Date is required"),
  status: studentAttendanceStatusSchema,
  note: z.string().max(500, "Note cannot exceed 500 characters").optional(),
});

export const bulkMarkStudentAttendanceSchema = z.object({
  date: z.string().min(1, "Date is required"),
  status: studentAttendanceStatusSchema.default("present"),
  userIds: z.array(z.string().uuid()).optional(),
  classId: z.string().uuid().optional(),
});

export const resolveStudentAttendanceSchema = z.object({
  status: studentAttendanceStatusSchema,
});

export const listStudentAttendanceQuerySchema = z.object({
  date: z.string().min(1, "Date is required"),
  classId: z.string().uuid().optional(),
});

export const listStudentAttendanceRangeQuerySchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  classId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
});

export const studentAttendanceIdParamSchema = z.string().uuid("Invalid attendance record ID format");

export type StudentAttendanceStatus = z.infer<typeof studentAttendanceStatusSchema>;
export type MarkStudentAttendanceDto = z.infer<typeof markStudentAttendanceSchema>;
export type BulkMarkStudentAttendanceDto = z.infer<typeof bulkMarkStudentAttendanceSchema>;
export type ResolveStudentAttendanceDto = z.infer<typeof resolveStudentAttendanceSchema>;
export type ListStudentAttendanceQueryDto = z.infer<typeof listStudentAttendanceQuerySchema>;
export type ListStudentAttendanceRangeQueryDto = z.infer<typeof listStudentAttendanceRangeQuerySchema>;
