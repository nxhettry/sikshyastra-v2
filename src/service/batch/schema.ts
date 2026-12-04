import z from "zod";

export const batchSchema = z.object({
  name: z
    .string()
    .min(1, "Batch name is required")
    .max(80, "Batch name cannot exceed 80 characters"),
  academicYearId: z.string().min(1, "Academic year is required"),
  description: z
    .string()
    .max(300, "Description cannot exceed 300 characters")
    .optional(),
  isActive: z.boolean().optional().default(true),
});

export const batchFilterSchema = z.object({
  academicYearId: z.string().optional(),
  search: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type BatchInput = z.infer<typeof batchSchema>;
export type BatchFilterInput = z.infer<typeof batchFilterSchema>;