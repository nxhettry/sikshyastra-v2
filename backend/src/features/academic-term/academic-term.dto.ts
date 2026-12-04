import { z } from "zod";

export const academicYearIdParamSchema = z.string().uuid("Invalid academic year ID format");
export const academicTermIdParamSchema = z.string().uuid("Invalid term ID format");

// A year's terms are generated from its type when the year is created (see
// academicTermService.ensureTermsForYear), so the only thing an operator
// changes afterwards is which one is currently running.
export const academicTermStatusSchema = z.object({
  status: z.enum(["planned", "active", "closed"]),
});

export type AcademicTermStatusInput = z.infer<typeof academicTermStatusSchema>;
