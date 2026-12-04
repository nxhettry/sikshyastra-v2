import { z } from "zod";

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const dayOfWeekSchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

export const periodSchema = z
  .object({
    startTime: z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/, "Invalid time format"),
    endTime: z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/, "Invalid time format"),
    classId: z.string().min(1, "Class is required"),
    sectionId: z.string().optional(),
    subjectId: z.string().min(1, "Subject is required"),
    roomNumber: z.string().max(20, "Room number cannot exceed 20 characters").optional(),
    isBreak: z.boolean().optional(),
    breakType: z.enum(["lunch", "short", "assembly"]).optional(),
  })
  .refine((period) => toMinutes(period.endTime) > toMinutes(period.startTime), {
    path: ["endTime"],
    message: "End time must be after start time",
  });

export const dayScheduleSchema = z.object({
  day: dayOfWeekSchema,
  periods: z.array(periodSchema).default([]),
  isActive: z.boolean().optional(),
});

export const createScheduleSchema = z.object({
  teacherId: z.string().min(1, "Teacher is required"),
  academicYear: z.string().optional(),
  semester: z.string().optional(),
  weeklySchedule: z.array(dayScheduleSchema).min(1, "Weekly schedule is required"),
  effectiveFrom: z.string().min(1, "Effective from date is required"),
  effectiveUntil: z.string().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
  acknowledgeConflicts: z.boolean().optional(),
});

export const updateScheduleSchema = createScheduleSchema.partial();

export const listScheduleQuerySchema = z.object({
  teacherId: z.string().optional(),
  academicYear: z.string().optional(),
  semester: z.string().optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export const scheduleIdParamSchema = z.string().uuid();

export type CreateScheduleDto = z.infer<typeof createScheduleSchema>;
export type UpdateScheduleDto = z.infer<typeof updateScheduleSchema>;
export type ListScheduleQueryDto = z.infer<typeof listScheduleQuerySchema>;
export type DayScheduleDto = z.infer<typeof dayScheduleSchema>;
export type PeriodDto = z.infer<typeof periodSchema>;
