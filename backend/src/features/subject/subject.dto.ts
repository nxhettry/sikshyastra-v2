import { z } from "zod";

const requiredString = (field: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} cannot exceed ${max} characters`);

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

const gradeListSchema = z
  .array(
    z.string().trim().min(1, "Grade is required").max(80, "Grade cannot exceed 80 characters")
  )
  .optional();

export const subjectSchema = z.object({
  name: requiredString("Subject name", 100),
  code: optionalTrimmedString(20),
  category: requiredString("Category", 60),
  description: optionalTrimmedString(500),
  credits: z.number().min(0, "Credits cannot be negative").max(10, "Credits cannot exceed 10").optional(),
  isCompulsory: z.boolean().optional(),
  grades: gradeListSchema,
  totalHours: z.number().min(0, "Total hours cannot be negative").optional(),
  isActive: z.boolean().optional(),
  classId: z.string().uuid("Invalid class ID format"),
});

export const updateSubjectSchema = subjectSchema.partial();

const bulkSubjectItemSchema = subjectSchema.omit({ classId: true });

export const bulkSubjectSchema = z.object({
  classId: z.string().uuid("Invalid class ID format"),
  subjects: z
    .array(bulkSubjectItemSchema)
    .min(1, "At least one subject is required")
    .max(100, "Cannot create more than 100 subjects at once"),
});

export const subjectQuerySchema = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  grade: z.string().optional(),
  classId: z.string().optional(),
  isCompulsory: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => {
      if (v === "true") return true;
      if (v === "false") return false;
      return undefined;
    }),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => {
      if (v === "true") return true;
      if (v === "false") return false;
      return undefined;
    }),
});

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export type SubjectDto = z.infer<typeof subjectSchema>;
export type UpdateSubjectDto = z.infer<typeof updateSubjectSchema>;
export type BulkSubjectDto = z.infer<typeof bulkSubjectSchema>;
export type SubjectQueryDto = z.infer<typeof subjectQuerySchema>;
