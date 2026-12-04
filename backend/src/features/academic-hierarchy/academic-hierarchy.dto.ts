import { z } from "zod";
import { nepaliDateSchema } from "../academic-year/academic-year.dto";

// The hierarchy-diff step only needs the four name fields a bulk-upload row
// carries — it works for both the student-records and accounting bulk rows.
export const hierarchyDiffRequestSchema = z.object({
  rows: z.array(
    z.object({
      academicYear: z.string().trim().optional(),
      className: z.string().trim().optional(),
      sectionName: z.string().trim().optional(),
      batchName: z.string().trim().optional(),
    }),
  ),
});

export const resolveMissingHierarchySchema = z.object({
  academicYears: z
    .array(
      z.object({
        title: z
          .string()
          .min(1)
          .max(20)
          .regex(/^\d{4}-\d{4}$/, "Title format should be YYYY-YYYY"),
        englishStartDate: z
          .string()
          .refine((date) => !Number.isNaN(Date.parse(date)), "Invalid English start date"),
        englishEndDate: z
          .string()
          .refine((date) => !Number.isNaN(Date.parse(date)), "Invalid English end date"),
        nepaliStartDate: nepaliDateSchema,
        nepaliEndDate: nepaliDateSchema,
      }),
    )
    .default([]),
  batches: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        academicYearTitle: z.string().min(1),
      }),
    )
    .default([]),
  classes: z
    .array(
      z.object({
        name: z.string().min(1).max(50),
        grade: z.string().min(1).max(80),
        academicYearTitle: z.string().min(1),
        batchName: z.string().min(1),
      }),
    )
    .default([]),
  sections: z
    .array(
      z.object({
        name: z.string().min(1).max(50),
        parentClassName: z.string().min(1),
        academicYearTitle: z.string().min(1),
        batchName: z.string().min(1),
      }),
    )
    .default([]),
});

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

export type HierarchyDiffRequest = z.infer<typeof hierarchyDiffRequestSchema>;
export type ResolveMissingHierarchyInput = z.infer<typeof resolveMissingHierarchySchema>;
