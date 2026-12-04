import { z } from "zod";
import { BILLING_CYCLES } from "../accounting/billing-cycle";
import { endNotBeforeStart, semesterRangeSchema } from "../accounting/course-session.dto";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Use YYYY-MM-DD");

// The course's session in the current academic year; its billing system is
// the course's default. Later years start from the academic year's dates.
const courseSessionInputSchema = z
  .object({
    startDate: dateSchema,
    endDate: dateSchema,
    semesters: z.array(semesterRangeSchema).min(2).max(4).optional(),
  })
  .refine(endNotBeforeStart, { path: ["endDate"], message: "The session cannot end before it starts" });

export const courseLevelUnits = ["year", "semester", "trimester"] as const;
export const coursePromotionCadences = ["annual", "semester", "trimester", "manual"] as const;
// What the Principal actually picks on the create form — "system" in the
// sense schools/universities use it ("annual system" vs "semester system").
// This maps 1:1 onto levelUnit/promotionCadence; periodsPerYear drives how
// many Class levels get generated from durationYears.
export const courseSystems = ["annual", "semester", "trimester"] as const;
export const periodsPerYearBySystem: Record<(typeof courseSystems)[number], number> = {
  annual: 1,
  semester: 2,
  trimester: 3,
};

const nameField = z
  .string()
  .trim()
  .min(1, "Course name is required")
  .max(100, "Course name cannot exceed 100 characters");

// Simple form: name + duration + system. totalLevels/levelUnit/promotionCadence
// are derived server-side from these — the Principal never types a raw level count.
export const courseCreationSchema = z.object({
  title: nameField,
  durationYears: z
    .number()
    .int("Duration must be a whole number of years")
    .min(1, "Duration must be at least 1 year")
    .max(20, "Duration cannot exceed 20 years"),
  system: z.enum(courseSystems).default("annual"),
  // Optional per-level display names (e.g. rename "Semester 1" to something
  // else) supplied by the live preview before submit. Falls back to
  // auto-generated names ("Year 1", "Semester 1", ...) when omitted.
  levelNames: z.array(z.string().trim().min(1).max(50)).optional(),
  isDefault: z.boolean().optional().default(false),
  defaultBillingCycle: z.enum(BILLING_CYCLES).optional().default("MONTHLY"),
  session: courseSessionInputSchema.optional(),
});

export const courseUpdateSchema = z.object({
  title: nameField.optional(),
  // "Safe edits only": duration can only increase (adds levels); reducing it
  // or changing the system once any class has active students is rejected by
  // the service, not the schema, since that check needs a DB read.
  durationYears: z
    .number()
    .int("Duration must be a whole number of years")
    .min(1, "Duration must be at least 1 year")
    .max(20, "Duration cannot exceed 20 years")
    .optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
  defaultBillingCycle: z.enum(BILLING_CYCLES).optional(),
});

export const renameLevelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Level name is required")
    .max(50, "Level name cannot exceed 50 characters"),
});

export const courseIdParamSchema = z.string().uuid("Invalid course ID format");

export type CourseCreationDto = z.infer<typeof courseCreationSchema>;
export type CourseUpdateDto = z.infer<typeof courseUpdateSchema>;
export type RenameLevelDto = z.infer<typeof renameLevelSchema>;
