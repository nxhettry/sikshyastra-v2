import { z } from "zod";

export const staffAttendanceStatusSchema = z.enum([
  "present",
  "absent",
  "late",
  "halfday",
  "leave",
]);

export const markStaffAttendanceSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  date: z.string().min(1, "Date is required"),
  status: staffAttendanceStatusSchema,
  note: z.string().max(500, "Note cannot exceed 500 characters").optional(),
});

export const bulkMarkStaffAttendanceSchema = z.object({
  date: z.string().min(1, "Date is required"),
  status: staffAttendanceStatusSchema.default("present"),
  userIds: z.array(z.string().uuid()).optional(),
  departmentId: z.string().uuid().optional(),
});

export const resolveStaffAttendanceSchema = z.object({
  status: staffAttendanceStatusSchema,
});

export const listStaffAttendanceQuerySchema = z.object({
  date: z.string().min(1, "Date is required"),
  departmentId: z.string().uuid().optional(),
});

export const listStaffAttendanceRangeQuerySchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  departmentId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
});

export const staffAttendanceIdParamSchema = z.string().uuid("Invalid attendance record ID format");

export type StaffAttendanceStatus = z.infer<typeof staffAttendanceStatusSchema>;
export type MarkStaffAttendanceDto = z.infer<typeof markStaffAttendanceSchema>;
export type BulkMarkStaffAttendanceDto = z.infer<typeof bulkMarkStaffAttendanceSchema>;
export type ResolveStaffAttendanceDto = z.infer<typeof resolveStaffAttendanceSchema>;
export type ListStaffAttendanceQueryDto = z.infer<typeof listStaffAttendanceQuerySchema>;
export type ListStaffAttendanceRangeQueryDto = z.infer<typeof listStaffAttendanceRangeQuerySchema>;
