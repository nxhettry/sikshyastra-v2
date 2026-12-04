import { z } from "zod";
import { receiptPaymentMethods } from "./accounting.dto";

const uuidField = z.string().trim().min(1, "Invalid identifier");

export const depositDharautiSchema = z.object({
  studentUserId: uuidField,
  amount: z.number().finite().positive(),
  paymentMethod: z.enum(receiptPaymentMethods).optional().default("cash"),
  notes: z.string().trim().max(500).optional(),
});

export const settleDharautiSchema = z.object({
  studentUserId: uuidField,
  amount: z.number().finite().positive(),
  notes: z.string().trim().max(500).optional(),
});

export const forfeitDharautiSchema = z.object({
  studentUserId: uuidField,
  amount: z.number().finite().positive(),
  reason: z.string().trim().max(500).optional(),
});

export const refundDharautiSchema = z.object({
  studentUserId: uuidField,
  amount: z.number().finite().positive(),
  paymentMethod: z.enum(receiptPaymentMethods).optional().default("cash"),
  notes: z.string().trim().max(500).optional(),
});

export const voidDharautiSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const dharautiReportQuerySchema = z.object({
  classId: z.string().trim().min(1).optional(),
  sectionId: z.string().trim().min(1).optional(),
  batchId: z.string().trim().min(1).optional(),
});

export type DepositDharautiInput = z.infer<typeof depositDharautiSchema>;
export type SettleDharautiInput = z.infer<typeof settleDharautiSchema>;
export type ForfeitDharautiInput = z.infer<typeof forfeitDharautiSchema>;
export type RefundDharautiInput = z.infer<typeof refundDharautiSchema>;
export type VoidDharautiInput = z.infer<typeof voidDharautiSchema>;
export type DharautiReportQuery = z.infer<typeof dharautiReportQuerySchema>;
