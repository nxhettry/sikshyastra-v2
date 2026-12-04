import { z } from "zod";

const uuidField = z.string().uuid("Invalid identifier");

export const createClassTestSchema = z
  .object({
    classId: uuidField,
    sectionId: uuidField.optional(),
    subjectId: uuidField,
    academicYear: z.string().trim().min(1, "Academic year is required").max(20),
    title: z.string().trim().min(1, "Title is required").max(150),
    testDate: z.string().min(1, "Test date is required"),
    fullMarks: z.number().positive("Full marks must be greater than 0"),
    passMarks: z.number().min(0).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.passMarks === undefined || data.passMarks <= data.fullMarks, {
    path: ["passMarks"],
    message: "Pass marks cannot exceed full marks",
  });

export const updateClassTestSchema = z
  .object({
    title: z.string().trim().min(1).max(150).optional(),
    testDate: z.string().min(1).optional(),
    fullMarks: z.number().positive().optional(),
    passMarks: z.number().min(0).optional().nullable(),
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .refine(
    (data) =>
      data.passMarks === undefined ||
      data.passMarks === null ||
      data.fullMarks === undefined ||
      data.passMarks <= data.fullMarks,
    { path: ["passMarks"], message: "Pass marks cannot exceed full marks" }
  );

export const resultEntrySchema = z
  .object({
    studentId: uuidField,
    marksObtained: z.number().min(0).optional().nullable(),
    isAbsent: z.boolean().optional(),
    remarks: z.string().trim().max(300).optional().nullable(),
  })
  .refine((r) => !(r.isAbsent && r.marksObtained != null), {
    path: ["marksObtained"],
    message: "An absent student cannot have marks",
  });

export const upsertResultsSchema = z.object({
  results: z.array(resultEntrySchema).min(1, "At least one result is required"),
});

export const listClassTestFiltersSchema = z.object({
  classId: uuidField.optional(),
  sectionId: uuidField.optional(),
  subjectId: uuidField.optional(),
  teacherId: uuidField.optional(),
  academicYear: z.string().trim().optional(),
  status: z.enum(["draft", "published"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type CreateClassTestDto = z.infer<typeof createClassTestSchema>;
export type UpdateClassTestDto = z.infer<typeof updateClassTestSchema>;
export type ResultEntryDto = z.infer<typeof resultEntrySchema>;
export type UpsertResultsDto = z.infer<typeof upsertResultsSchema>;
export type ListClassTestFiltersDto = z.infer<typeof listClassTestFiltersSchema>;
