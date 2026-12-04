import z from "zod";

const nepaliDateSchema = z.object({
  year: z
    .number()
    .min(2070, "Nepali year cannot be less than 2070")
    .max(2100, "Nepali year cannot exceed 2100"),
  month: z
    .number()
    .min(1, "Month must be between 1-12")
    .max(12, "Month must be between 1-12"),
  day: z
    .number()
    .min(1, "Day must be between 1-32")
    .max(32, "Day must be between 1-32"),
  formatted: z
    .string()
    .regex(
      /^\d{4}\/\d{2}\/\d{2}$/,
      "Formatted date should be in YYYY/MM/DD format",
    ),
});

export const academicYearCreationSchema = z
  .object({
    title: z
      .string()
      .min(1, "Academic year title is required")
      .max(20, "Title cannot exceed 20 characters")
      .regex(/^\d{4}-\d{4}$/, "Title format should be YYYY-YYYY"),
    englishStartDate: z
      .string()
      .refine((date) => !isNaN(Date.parse(date)), "Invalid English start date"),
    englishEndDate: z
      .string()
      .refine((date) => !isNaN(Date.parse(date)), "Invalid English end date"),
    nepaliStartDate: nepaliDateSchema,
    nepaliEndDate: nepaliDateSchema,
    description: z
      .string()
      .max(500, "Description cannot exceed 500 characters")
      .optional(),
    // How the year is divided. Terms are generated from this once, at
    // creation, and every enrollment in the year belongs to one of them.
    termType: z.enum(["FULL_YEAR", "SEMESTER", "TRIMESTER"]).optional(),
    admissionStartDate: z
      .string()
      .refine(
        (date) => !isNaN(Date.parse(date)),
        "Invalid admission start date",
      )
      .optional(),
    admissionEndDate: z
      .string()
      .refine((date) => !isNaN(Date.parse(date)), "Invalid admission end date")
      .optional(),
    admissionNepaliStartDate: nepaliDateSchema.optional(),
    admissionNepaliEndDate: nepaliDateSchema.optional(),
    isDefault: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    // Validate English dates
    const startDate = new Date(data.englishStartDate);
    const endDate = new Date(data.englishEndDate);

    if (startDate >= endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be after start date",
        path: ["englishEndDate"],
      });
    }

    // Validate admission dates if provided
    if (data.admissionStartDate && data.admissionEndDate) {
      const admissionStart = new Date(data.admissionStartDate);
      const admissionEnd = new Date(data.admissionEndDate);

      if (admissionStart >= admissionEnd) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Admission end date must be after admission start date",
          path: ["admissionEndDate"],
        });
      }
    }

    // Validate Nepali dates
    const nepaliStartNum =
      data.nepaliStartDate.year * 10000 +
      data.nepaliStartDate.month * 100 +
      data.nepaliStartDate.day;
    const nepaliEndNum =
      data.nepaliEndDate.year * 10000 +
      data.nepaliEndDate.month * 100 +
      data.nepaliEndDate.day;

    if (nepaliStartNum >= nepaliEndNum) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nepali end date must be after Nepali start date",
        path: ["nepaliEndDate"],
      });
    }

    // Validate admission nepali dates if provided
    if (data.admissionNepaliStartDate && data.admissionNepaliEndDate) {
      const admissionNepaliStartNum =
        data.admissionNepaliStartDate.year * 10000 +
        data.admissionNepaliStartDate.month * 100 +
        data.admissionNepaliStartDate.day;
      const admissionNepaliEndNum =
        data.admissionNepaliEndDate.year * 10000 +
        data.admissionNepaliEndDate.month * 100 +
        data.admissionNepaliEndDate.day;

      if (admissionNepaliStartNum >= admissionNepaliEndNum) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Admission Nepali end date must be after admission Nepali start date",
          path: ["admissionNepaliEndDate"],
        });
      }
    }
  });

export const academicYearUpdateSchema = academicYearCreationSchema
  .partial()
  .extend({
    status: z.enum(["active", "upcoming", "completed"]).optional(),
  });

export const academicYearFiltersSchema = z.object({
  status: z
    .enum(["active", "upcoming", "completed", "all"])
    .optional()
    .default("all"),
  search: z.string().optional(),
  isDefault: z.boolean().optional(),
  admissionOpen: z.boolean().optional(),
});

export const setDefaultAcademicYearSchema = z.object({
  academicYearId: z.string().min(1, "Academic year ID is required"),
});

export type AcademicYearCreationInput = z.infer<
  typeof academicYearCreationSchema
>;
export type AcademicYearUpdateInput = z.infer<typeof academicYearUpdateSchema>;
export type AcademicYearFiltersInput = z.infer<
  typeof academicYearFiltersSchema
>;
export type SetDefaultAcademicYearInput = z.infer<
  typeof setDefaultAcademicYearSchema
>;
