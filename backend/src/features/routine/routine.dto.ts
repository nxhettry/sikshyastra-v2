import { z } from "zod";

export const dayOfWeekSchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

const timeSchema = z
  .string()
  .regex(/^([0-1]\d|2[0-3]):[0-5]\d$/, "Invalid time format (expected HH:MM)");

const uuidField = z.string().uuid("Invalid identifier");

// Identifies (and, on POST, creates) exactly one routine — the
// (schoolId, classId, sectionId, academicYear) unique key.
export const routineIdentitySchema = z.object({
  classId: uuidField,
  sectionId: uuidField.optional(),
  academicYear: z.string().trim().min(1, "Academic year is required"),
});

export const createRoutineSchema = routineIdentitySchema.extend({
  effectiveFrom: z.string().min(1, "Effective from date is required"),
  effectiveUntil: z.string().optional(),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
});

export const updateRoutineSchema = z.object({
  effectiveFrom: z.string().min(1).optional(),
  effectiveUntil: z.string().nullable().optional(),
  notes: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});

export const createSlotSchema = z
  .object({
    label: z.string().trim().min(1, "Label is required").max(60),
    startTime: timeSchema,
    endTime: timeSchema,
    isBreak: z.boolean().optional().default(false),
    breakType: z.enum(["lunch", "short", "assembly"]).optional(),
  })
  .refine((slot) => slot.endTime > slot.startTime, {
    path: ["endTime"],
    message: "End time must be after start time",
  });

export const updateSlotSchema = z
  .object({
    label: z.string().trim().min(1).max(60).optional(),
    startTime: timeSchema.optional(),
    endTime: timeSchema.optional(),
    isBreak: z.boolean().optional(),
    breakType: z.enum(["lunch", "short", "assembly"]).nullable().optional(),
    orderIndex: z.number().int().min(0).optional(),
  })
  .refine(
    (slot) =>
      !slot.startTime || !slot.endTime || slot.endTime > slot.startTime,
    { path: ["endTime"], message: "End time must be after start time" }
  );

export const periodCellSchema = z.object({
  slotId: uuidField,
  dayOfWeek: dayOfWeekSchema,
  subjectId: uuidField.nullable().optional(),
  teacherId: uuidField.nullable().optional(),
  roomNumber: z.string().trim().max(20).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

export const upsertPeriodsSchema = z.object({
  periods: z.array(periodCellSchema).min(1, "At least one cell is required"),
  // When true, hard teacher-conflicts are written anyway (the caller has
  // already been shown the conflict and chose to proceed) — same escape
  // hatch schedule.service.ts's createSchedule/updateSchedule already use.
  acknowledgeConflicts: z.boolean().optional(),
  // When true, nothing is written — the endpoint only reports what would
  // conflict, for a live preview before the user commits.
  dryRun: z.boolean().optional(),
});

export const copyDaySchema = z.object({
  fromDay: dayOfWeekSchema,
  toDays: z.array(dayOfWeekSchema).min(1, "Pick at least one target day"),
  acknowledgeConflicts: z.boolean().optional(),
});

export const routineIdParamSchema = z.string().uuid("Invalid routine ID format");
export const slotIdParamSchema = z.string().uuid("Invalid slot ID format");

export type RoutineIdentityDto = z.infer<typeof routineIdentitySchema>;
export type CreateRoutineDto = z.infer<typeof createRoutineSchema>;
export type UpdateRoutineDto = z.infer<typeof updateRoutineSchema>;
export type CreateSlotDto = z.infer<typeof createSlotSchema>;
export type UpdateSlotDto = z.infer<typeof updateSlotSchema>;
export type PeriodCellDto = z.infer<typeof periodCellSchema>;
export type UpsertPeriodsDto = z.infer<typeof upsertPeriodsSchema>;
export type CopyDayDto = z.infer<typeof copyDaySchema>;
