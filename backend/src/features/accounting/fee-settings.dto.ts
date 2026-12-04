import { z } from "zod";

/** Journal voucher series share the same counter table, so their prefixes are taken. */
const RESERVED_PREFIXES = ["JV", "PV", "RV", "SV", "PUV", "CV"];

const prefix = z
  .string()
  .trim()
  .regex(/^[A-Z][A-Z0-9]{0,9}$/, "Use 1–10 capital letters or digits, starting with a letter")
  .refine((p) => !RESERVED_PREFIXES.includes(p), "This prefix is used for journal vouchers");

export const feeSettingsSchema = z
  .object({
    feeDueDays: z.number().int().min(0).max(90).optional(),
    creditNotePrefix: prefix.optional(),
    refundPrefix: prefix.optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), { message: "Nothing to update" })
  .refine((d) => !d.creditNotePrefix || d.creditNotePrefix !== d.refundPrefix, {
    path: ["refundPrefix"],
    message: "Credit notes and refunds need different prefixes",
  });

export type FeeSettingsInput = z.infer<typeof feeSettingsSchema>;
