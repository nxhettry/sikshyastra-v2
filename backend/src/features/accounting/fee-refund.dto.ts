import { z } from "zod";
import { receiptPaymentMethods } from "./accounting.dto";

export const refundAdvanceSchema = z.object({
  admissionId: z.string().uuid().optional(),
  amount: z.number().finite().positive(),
  paymentMethod: z.enum(receiptPaymentMethods),
  reference: z.string().trim().max(100).optional(),
  reason: z.string().trim().min(3, "Give a reason").max(300),
});

export type RefundAdvanceInput = z.infer<typeof refundAdvanceSchema>;
