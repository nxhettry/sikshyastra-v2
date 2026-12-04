import { z } from "zod";
import { BILLING_CYCLES } from "./billing-cycle";

const monthKeySchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Use YYYY-MM-DD");

export const semesterRangeSchema = z.object({ start: monthKeySchema, end: monthKeySchema });

export const courseSessionFieldsSchema = z.object({
  cycle: z.enum(BILLING_CYCLES),
  startDate: dateSchema,
  endDate: dateSchema,
  semesters: z.array(semesterRangeSchema).min(2).max(4).optional(),
});

const endNotBeforeStart = (d: { startDate: string; endDate: string }) =>
  d.endDate.slice(0, 10) >= d.startDate.slice(0, 10);

export const saveCourseSessionSchema = courseSessionFieldsSchema
  .extend({ academicYearId: z.string().uuid().optional() })
  .refine(endNotBeforeStart, { path: ["endDate"], message: "The session cannot end before it starts" });

export type SaveCourseSessionInput = z.infer<typeof saveCourseSessionSchema>;

export { endNotBeforeStart };
