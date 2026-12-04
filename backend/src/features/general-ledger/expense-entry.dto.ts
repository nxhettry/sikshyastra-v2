import { z } from "zod";

export const expenseEntryLineSchema = z.object({
  accountId: z.string().uuid(),
  description: z.string().optional(),
  amount: z.number().positive(),
});

export const createExpenseEntrySchema = z
  .object({
    entryNumber: z.string().min(1),
    vendorId: z.string().uuid().optional(),
    entryDate: z.string().min(1),
    // Billwise VAT toggle — same recipe as Purchase Bill, see docs/ACCOUNTING.md.
    isVatBill: z.boolean().default(false),
    vatRate: z.number().nonnegative().default(13),
    lines: z.array(expenseEntryLineSchema).min(1),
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
  })
  .refine((d) => d.paymentMode === "CASH" || !!d.vendorId, {
    message: "vendorId is required when paymentMode is CREDIT",
    path: ["vendorId"],
  });

export const listExpenseEntriesQuerySchema = z.object({
  vendorId: z.string().uuid().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export type ExpenseEntryLineInput = z.infer<typeof expenseEntryLineSchema>;
export type CreateExpenseEntryInput = z.infer<typeof createExpenseEntrySchema>;
export type ListExpenseEntriesQuery = z.infer<typeof listExpenseEntriesQuerySchema>;
