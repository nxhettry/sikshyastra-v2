import { z } from "zod";

export const examTypeSchema = z.enum([
  "TERMINAL",
  "FINAL",
  "PRE_BOARD",
  "UNIT_TEST",
  "OTHER",
]);

export const symbolSchemeUpsertSchema = z.object({
  examType: examTypeSchema,
  code: z.string().trim().min(1, "Code is required").max(20),
  template: z
    .string()
    .trim()
    .min(1, "Template is required")
    .max(80)
    .refine((t) => /\{SEQ:\d+\}/.test(t), {
      message: "Template must include a {SEQ:n} token",
    }),
});

export const generateSymbolNumbersSchema = z.object({
  // Restrict generation to specific class-sections within the exam's own
  // scope, or omit to generate for every class-section the exam covers.
  classSectionIds: z.array(z.string().uuid()).optional(),
});

export type ExamType = z.infer<typeof examTypeSchema>;
export type SymbolSchemeUpsertDto = z.infer<typeof symbolSchemeUpsertSchema>;
export type GenerateSymbolNumbersDto = z.infer<typeof generateSymbolNumbersSchema>;
