import z from "zod";

export const ClassSchema = z.object({
  name: z
    .string()
    .min(1, "Class name is required")
    .max(35, "Class name cannot exceed 35 characters"),
  grade: z.enum(["first_year", "second_year", "third_year", "fourth_year"]),
  academicYear: z
    .string()
    .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY"),
  batchId: z.string().optional(),
  capacity: z
    .number()
    .min(1, "Capacity must be at least 1")
    .max(100, "Capacity cannot exceed 100")
    .optional(),
  classTeacher: z.string().optional(),
  description: z.string().optional(),
  parentClass: z.string().optional(),
  isActive: z.boolean().optional(),
  isSection: z.boolean().optional(),
}).refine(
  (data) => {
    // If isSection is true, parentClass must be provided
    if (data.isSection && !data.parentClass) {
      return false;
    }
    return true;
  },
  {
    message: "Parent class is required when creating a section",
    path: ["parentClass"],
  }
).refine(
  (data) => {
    if (!data.isSection && !data.batchId) {
      return false;
    }
    return true;
  },
  {
    message: "Batch is required when creating a main class",
    path: ["batchId"],
  }
);

export type ClassSchemaType = z.infer<typeof ClassSchema>;
