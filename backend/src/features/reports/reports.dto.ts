import { z } from "zod";
import { daySpan } from "../../lib/school-days";

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const optionalId = z.string().trim().min(1).optional();

const rangeSchema = (maxDays: number) =>
  z
    .object({ startDate: dayKey, endDate: dayKey })
    .refine((value) => value.startDate <= value.endDate, {
      message: "Start date cannot be after end date",
      path: ["endDate"],
    })
    .refine((value) => daySpan(value.startDate, value.endDate) <= maxDays, {
      message: `Date range cannot exceed ${maxDays} days`,
      path: ["endDate"],
    });

export const ATTENDANCE_REPORT_MAX_DAYS = 186;
export const ACTIVITY_REPORT_MAX_DAYS = 366;

export const attendanceReportQuerySchema = rangeSchema(ATTENDANCE_REPORT_MAX_DAYS).and(
  z.object({ classId: optionalId, departmentId: optionalId })
);

export const performanceReportQuerySchema = z.object({
  examId: z.string().uuid("Pick an exam"),
  classId: optionalId,
});

export const scheduleReportQuerySchema = z.object({
  classId: optionalId,
  teacherId: optionalId,
});

export const activityReportQuerySchema = rangeSchema(ACTIVITY_REPORT_MAX_DAYS).and(
  z.object({ role: z.string().trim().toLowerCase().optional() })
);

export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;
export type PerformanceReportQuery = z.infer<typeof performanceReportQuerySchema>;
export type ScheduleReportQuery = z.infer<typeof scheduleReportQuerySchema>;
export type ActivityReportQuery = z.infer<typeof activityReportQuerySchema>;
