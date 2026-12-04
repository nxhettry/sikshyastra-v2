import { z } from "zod";

// Mirrors PrintKind in src/lib/printing/types.ts.
export const printDocKindSchema = z.enum(["feeBill", "classRoutine", "examRoutine", "admitCard", "admitCardBatch", "reportCard", "reportCardBatch"]);

// Mirrors Variant in src/lib/printing/types.ts.
export const printVariantSchema = z.enum(["modern", "classic", "minimal", "compact", "premium"]);

// Mirrors PaperSize in src/lib/printing/types.ts.
export const printPaperSizeSchema = z.enum(["A4", "A5"]);

// Mirrors PrintOptions in src/lib/printing/types.ts — a part key mapped to shown/hidden. Absent keys mean "shown".
export const printOptionsSchema = z.record(z.string().min(1).max(40), z.boolean());

export const printDocKindParamSchema = z.object({
  docKind: printDocKindSchema,
});

export const upsertPrintPreferenceSchema = z.object({
  variant: printVariantSchema,
  paperSize: printPaperSizeSchema,
  options: printOptionsSchema.default({}),
});

export type PrintDocKindDto = z.infer<typeof printDocKindSchema>;
export type PrintOptionsDto = z.infer<typeof printOptionsSchema>;
export type UpsertPrintPreferenceDto = z.infer<typeof upsertPrintPreferenceSchema>;
