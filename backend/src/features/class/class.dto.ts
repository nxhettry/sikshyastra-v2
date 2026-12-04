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

const optionalUuid = z
  .union([z.string().uuid("Invalid identifier format"), z.literal("")])
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const createClassSchema = z
  .object({
    name: requiredString("Class name", 50),
    grade: requiredString("Grade", 80),
    academicYear: requiredString("Academic year", 40),
    batchId: optionalUuid,
    capacity: z
      .number()
      .int("Capacity must be a whole number")
      .min(1, "Capacity must be at least 1")
      .max(1000, "Capacity cannot exceed 1000")
      .optional(),
    classTeacher: optionalUuid,
    description: optionalTrimmedString(500),
    parentClass: optionalUuid,
    isActive: z.boolean().optional(),
    // Keep legacy client compatibility while ignoring this field in persistence.
    isSection: z.boolean().optional(),
  })
  .refine((data) => !(data.isSection && !data.parentClass), {
    message: "Parent class is required when creating a section",
    path: ["parentClass"],
  });

export const updateClassSchema = z.object({
  name: requiredString("Class name", 50).optional(),
  grade: requiredString("Grade", 80).optional(),
  academicYear: requiredString("Academic year", 40).optional(),
  batchId: optionalUuid,
  capacity: z
    .number()
    .int("Capacity must be a whole number")
    .min(1, "Capacity must be at least 1")
    .max(1000, "Capacity cannot exceed 1000")
    .optional(),
  classTeacher: optionalUuid,
  description: optionalTrimmedString(500),
  parentClass: optionalUuid,
  isActive: z.boolean().optional(),
  isSection: z.boolean().optional(),
});

export const listClassesQuerySchema = z.object({
  grade: z.string().optional(),
  academicYear: z.string().optional(),
  batchId: z.string().optional(),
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

export const createManyClassesSchema = z
  .object({
    names: z
      .array(requiredString("Class name", 50))
      .min(1, "Provide at least one name"),
    grade: requiredString("Grade", 80),
    academicYear: requiredString("Academic year", 40),
    batchId: optionalUuid,
    capacity: z
      .number()
      .int("Capacity must be a whole number")
      .min(1, "Capacity must be at least 1")
      .max(1000, "Capacity cannot exceed 1000")
      .optional(),
    classTeacher: optionalUuid,
    description: optionalTrimmedString(500),
    parentClass: optionalUuid,
    isActive: z.boolean().optional(),
    isSection: z.boolean().optional(),
  })
  .refine((data) => !(data.isSection && !data.parentClass), {
    message: "Parent class is required when creating a section",
    path: ["parentClass"],
  });

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export const classIdParamSchema = z.string().uuid("Invalid class ID format");

export type CreateClassDto = z.infer<typeof createClassSchema>;
export type CreateManyClassesDto = z.infer<typeof createManyClassesSchema>;
export type UpdateClassDto = z.infer<typeof updateClassSchema>;
export type ListClassesQueryDto = z.infer<typeof listClassesQuerySchema>;
