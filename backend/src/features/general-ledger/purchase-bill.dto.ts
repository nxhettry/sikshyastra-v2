import { z } from "zod";

const inventoryLineSchema = z.object({
  lineType: z.literal("INVENTORY"),
  itemId: z.string().uuid(),
  description: z.string().optional(),
  quantity: z.number().positive(),
  unitCost: z.number().nonnegative(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional(),
});

const expenseLineSchema = z.object({
  lineType: z.literal("EXPENSE"),
  accountId: z.string().uuid(),
  description: z.string().optional(),
  amount: z.number().positive(),
});

export const purchaseBillLineSchema = z.discriminatedUnion("lineType", [
  inventoryLineSchema,
  expenseLineSchema,
]);

export const createPurchaseBillSchema = z
  .object({
    billNumber: z.string().min(1),
    vendorId: z.string().uuid(),
    billDate: z.string().min(1),
    // Billwise VAT toggle — see docs/ACCOUNTING.md.
    isVatBill: z.boolean().default(false),
    vatRate: z.number().nonnegative().default(13),
    lines: z.array(purchaseBillLineSchema).min(1),
    paymentMode: z.enum(["CASH", "CREDIT"]),
    cashOrBankAccountId: z.string().uuid().optional(),
    payableAccountId: z.string().uuid().optional(),
    vatAccountId: z.string().uuid().optional(),
    memo: z.string().optional(),
    reference: z.string().optional(),
    attachmentUrl: z.string().url().optional(),
    attachmentName: z.string().optional(),
    attachmentType: z.string().optional(),
    attachmentSize: z.number().int().nonnegative().optional(),
  })
  .refine((d) => d.paymentMode === "CREDIT" || !!d.cashOrBankAccountId, {
    message: "cashOrBankAccountId is required when paymentMode is CASH",
    path: ["cashOrBankAccountId"],
  });

export const listPurchaseBillsQuerySchema = z.object({
  vendorId: z.string().uuid().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export type PurchaseBillLineInput = z.infer<typeof purchaseBillLineSchema>;
export type CreatePurchaseBillInput = z.infer<typeof createPurchaseBillSchema>;
export type ListPurchaseBillsQuery = z.infer<typeof listPurchaseBillsQuerySchema>;
