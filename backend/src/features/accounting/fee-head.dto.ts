import { z } from "zod";

/** Fee head key: lowercase identifier stored on fee rules, ledger entries and schemes. */
export const feeHeadKeySchema = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9_]{1,39}$/, "Use 2–40 lowercase letters, digits or underscores, starting with a letter");

const labelSchema = z.string().trim().min(1, "Name is required").max(80);

export const createFeeHeadSchema = z.object({
  label: labelSchema,
  key: feeHeadKeySchema.optional(),
});

export const updateFeeHeadSchema = z
  .object({ label: labelSchema.optional(), isActive: z.boolean().optional() })
  .refine((d) => d.label !== undefined || d.isActive !== undefined, { message: "Nothing to update" });

export type CreateFeeHeadInput = z.infer<typeof createFeeHeadSchema>;
export type UpdateFeeHeadInput = z.infer<typeof updateFeeHeadSchema>;
