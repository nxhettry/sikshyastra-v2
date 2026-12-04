import { z } from "zod";

export const fiscalYearStatuses = ["upcoming", "active", "closed"] as const;
export type FiscalYearStatus = (typeof fiscalYearStatuses)[number];

export const fiscalYearCreationSchema = z
  .object({
    title: z.string().min(1, "Title is required").max(20, "Title cannot exceed 20 characters"),
    startDate: z.string().refine((date) => !Number.isNaN(Date.parse(date)), "Invalid start date"),
    endDate: z.string().refine((date) => !Number.isNaN(Date.parse(date)), "Invalid end date"),
    isCurrent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.startDate) >= new Date(data.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be after start date",
        path: ["endDate"],
      });
    }
  });

export const fiscalYearUpdateSchema = z
  .object({
    title: z.string().min(1).max(20).optional(),
    startDate: z
      .string()
      .refine((date) => !Number.isNaN(Date.parse(date)), "Invalid start date")
      .optional(),
    endDate: z
      .string()
      .refine((date) => !Number.isNaN(Date.parse(date)), "Invalid end date")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && new Date(data.startDate) >= new Date(data.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be after start date",
        path: ["endDate"],
      });
    }
  });

export const fiscalYearIdParamSchema = z.string().uuid("Invalid fiscal year ID format");

export type FiscalYearCreationDto = z.infer<typeof fiscalYearCreationSchema>;
export type FiscalYearUpdateDto = z.infer<typeof fiscalYearUpdateSchema>;
