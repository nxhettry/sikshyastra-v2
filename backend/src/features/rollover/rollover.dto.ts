import { z } from "zod";

export const courseIdParamSchema = z.string().uuid("Invalid course ID format");

// The principal reviews the preview, then submits exactly the students they
// want moved this run — anyone left out just stays where they are (an
// "exception" to be handled manually, e.g. a repeat via the existing
// promotion tool). The server re-derives each student's source/target class
// and batch itself rather than trusting client-supplied targets.
export const commitRolloverSchema = z.object({
  targetAcademicYearId: z.string().uuid("Invalid academic year ID format"),
  // Which term of the target year to roll into. Omitted means the year's
  // default term, which for an annual course is its single "Full Year".
  termId: z.string().uuid("Invalid term ID format").optional(),
  dueHandling: z.enum(["block", "waive", "carry_forward"]).default("block"),
  includedStudentIds: z.array(z.string().uuid()).min(1, "Select at least one student"),
});

export type CommitRolloverInput = z.infer<typeof commitRolloverSchema>;
