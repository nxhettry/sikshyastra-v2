import { z } from "zod";
import { feeHeadKeySchema } from "./fee-head.dto";

export const issueCreditNoteSchema = z.object({
  admissionId: z.string().uuid().optional(),
  period: z.string().regex(/^(admission|opening_balance|\d{4}-(0[1-9]|1[0-2]))$/, "Pick a billed period"),
  lines: z
    .array(z.object({ headKey: feeHeadKeySchema, amount: z.number().finite().positive() }))
    .min(1, "Add at least one line")
    .max(20),
  reason: z.string().trim().min(3, "Give a reason").max(300),
});

export type IssueCreditNoteInput = z.infer<typeof issueCreditNoteSchema>;
