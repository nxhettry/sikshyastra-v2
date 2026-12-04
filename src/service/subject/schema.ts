import z from "zod";

export const SubjectSchema = z.object({
  name: z
    .string()
    .min(1, "Subject name is required")
    .max(100, "Subject name cannot exceed 100 characters"),

  code: z
    .string()
    .max(20, "Subject code cannot exceed 20 characters")
    .optional(),
  category: z.enum([
    "core",
    "elective",
    "language",
    "science",
    "mathematics",
    "social_studies",
    "arts",
    "physical_education",
    "computer_science",
    "vocational",
  ]),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  credits: z
    .number()
    .min(0, "Credits cannot be negative")
    .max(10, "Credits cannot exceed 10")
    .optional(),

  isCompulsory: z.boolean().optional(),
  totalHours: z.number().optional(),
  isActive: z.boolean().optional(),
  classId: z.string().min(1, "Class ID is required"),
});

export type SubjectSchemaType = z.infer<typeof SubjectSchema>;
