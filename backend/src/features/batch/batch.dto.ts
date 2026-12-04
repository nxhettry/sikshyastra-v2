import { z } from "zod";

export const createBatchSchema = z.object({
  name: z
    .string()
    .min(1, "Batch name is required")
    .max(80, "Batch name cannot exceed 80 characters"),
  // Every batch is an intake cohort of a specific Course (e.g. "BIT 2081
  // Batch") — required so the batch always knows what program its students
  // are progressing through.
  courseId: z.string().uuid("Invalid course ID format"),
  academicYearId: z.string().min(1, "Academic year is required"),
  academicYear: z
    .string()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY")
    .optional(),
  description: z
    .string()
    .max(300, "Description cannot exceed 300 characters")
    .optional(),
  isActive: z.boolean().optional().default(true),
});

export const listBatchQuerySchema = z.object({
  academicYearId: z.string().optional(),
  courseId: z.string().optional(),
  search: z.string().optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
});

export const updateBatchSchema = createBatchSchema.partial();

export const batchIdParamSchema = z.string().uuid("Invalid batch ID format");

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export type CreateBatchDto = z.infer<typeof createBatchSchema>;
export type UpdateBatchDto = z.infer<typeof updateBatchSchema>;
export type ListBatchQueryDto = z.infer<typeof listBatchQuerySchema>;
