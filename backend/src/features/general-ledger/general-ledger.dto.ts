import { AccountSubType, AccountType, PartyType } from "@prisma/client";
import { z } from "zod";

export const tokenPayloadSchema = z.object({
  userId: z.string().min(1),
  role: z.string().min(1),
  permissions: z.array(z.string()).optional(),
});

export const accountSchema = z.object({
  name: z.string().min(2),
  nameNp: z.string().optional(),
  code: z.string().min(1),
  type: z.nativeEnum(AccountType),
  subType: z.nativeEnum(AccountSubType).optional().nullable(),
  parentId: z.string().uuid().optional().nullable(),
  description: z.string().optional(),
  isBankAccount: z.boolean().optional(),
  bankName: z.string().optional(),
  bankBranch: z.string().optional(),
  accountNumber: z.string().optional(),
  openingDebit: z.number().min(0).optional(),
  openingCredit: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const accountUpdateSchema = accountSchema.partial();

// Quick-add shortcut for expense heads/sub-heads (used from the Expense Entry
// form). The account code is auto-derived server-side — see
// GeneralLedgerService.quickCreateExpenseAccount.
export const quickCreateExpenseAccountSchema = z.object({
  name: z.string().min(2),
  nameNp: z.string().optional(),
  parentId: z.string().uuid().optional(),
});

const journalLineSchema = z.object({
  accountId: z.string().uuid(),
  debit: z.number().min(0),
  credit: z.number().min(0),
  description: z.string().optional(),
  costCenter: z.string().optional(),
  partyType: z.nativeEnum(PartyType).optional().nullable(),
  partyId: z.string().optional().nullable(),
  partyLabel: z.string().optional().nullable(),
});

export const journalSchema = z.object({
  voucherType: z.enum(["JV", "PV", "RV", "CV", "SV", "PUV"]).optional(),
  memo: z.string().optional(),
  narration: z.string().optional(),
  reference: z.string().optional(),
  date: z.string().optional(),
  sourceType: z.string().optional(),
  sourceId: z.string().optional(),
  lines: z.array(journalLineSchema).min(2),
});

export const listAccountsQuerySchema = z.object({
  type: z.nativeEnum(AccountType).optional(),
  subType: z.nativeEnum(AccountSubType).optional(),
  activeOnly: z.enum(["true", "false"]).optional(),
  flat: z.enum(["true", "false"]).optional(),
});

export const listJournalEntriesQuerySchema = z.object({
  voucherType: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  accountId: z.string().optional(),
});

export const trialBalanceQuerySchema = z.object({
  asOfDate: z.string().optional(),
});

export const profitLossQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export const balanceSheetQuerySchema = z.object({
  asOfDate: z.string().optional(),
});

export const accountLedgerQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export const partyLedgerQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  accountId: z.string().uuid().optional(),
});

export const partyBalancesQuerySchema = z.object({
  asOfDate: z.string().optional(),
  accountId: z.string().uuid().optional(),
  nonZeroOnly: z.enum(["true", "false"]).optional(),
});

export const partyTypeParamSchema = z.object({
  partyType: z.nativeEnum(PartyType),
});

// ---------------------------------------------------------------------------
// Posting helpers — school-specific shortcuts that compose JournalInput under
// the hood. See ACCOUNTING.md §6 TODO #3.
// ---------------------------------------------------------------------------

const moneyAmount = z.number().positive();
const optionalAccountId = z.string().uuid().optional();

export const billStudentSchema = z.object({
  studentId: z.string().min(1),
  studentLabel: z.string().min(1),
  incomeAccountId: z.string().uuid(),
  receivableAccountId: optionalAccountId,
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const studentReceiptSchema = z.object({
  studentId: z.string().min(1),
  studentLabel: z.string().min(1),
  cashOrBankAccountId: z.string().uuid(),
  receivableAccountId: optionalAccountId,
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const scholarshipSchema = z.object({
  studentId: z.string().min(1),
  studentLabel: z.string().min(1),
  amount: moneyAmount,
  discountAccountId: optionalAccountId,
  receivableAccountId: optionalAccountId,
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const vendorBillSchema = z.object({
  // Real Vendor master FK — partyLabel is resolved server-side from the
  // vendor's current name, never trusted from the client.
  vendorId: z.string().uuid(),
  expenseAccountId: z.string().uuid(),
  payableAccountId: optionalAccountId,
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const payVendorSchema = z
  .object({
    vendorId: z.string().uuid(),
    bankAccountId: z.string().uuid(),
    payableAccountId: optionalAccountId,
    amount: moneyAmount,
    // Which open bill this payment settles first. Omit (or "auto") to apply
    // oldest-unpaid-first across the vendor's open bills; any amount left
    // over after every open bill is settled is recorded as advance credit.
    // targetBillId without targetBillType (or vice versa) is invalid.
    targetBillType: z.enum(["PURCHASE_BILL", "EXPENSE_ENTRY"]).optional(),
    targetBillId: z.string().uuid().optional(),
    date: z.string().optional(),
    memo: z.string().optional(),
    reference: z.string().optional(),
  })
  .refine((d) => Boolean(d.targetBillType) === Boolean(d.targetBillId), {
    message: "targetBillType and targetBillId must be provided together",
    path: ["targetBillId"],
  });

export const accruePayrollSchema = z.object({
  staffId: z.string().min(1),
  staffLabel: z.string().min(1),
  salaryExpenseAccountId: z.string().uuid(),
  grossSalary: moneyAmount,
  tds: z.number().min(0).optional(),
  employeePf: z.number().min(0).optional(),
  employeeSsf: z.number().min(0).optional(),
  employerPf: z.number().min(0).optional(),
  employerSsf: z.number().min(0).optional(),
  salaryPayableAccountId: optionalAccountId,
  tdsPayableAccountId: optionalAccountId,
  pfPayableAccountId: optionalAccountId,
  ssfPayableAccountId: optionalAccountId,
  pfContributionExpenseAccountId: optionalAccountId,
  ssfContributionExpenseAccountId: optionalAccountId,
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const payPayrollSchema = z.object({
  staffId: z.string().min(1),
  staffLabel: z.string().min(1),
  bankAccountId: z.string().uuid(),
  salaryPayableAccountId: optionalAccountId,
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const sellGoodsItemSchema = z
  .object({
    description: z.string().min(1),
    quantity: z.number().positive(),
    unitPrice: z.number().min(0),
    // When inventoryItemId is set, unitCost and the three account ids below are
    // pulled from the InventoryItem (caller-supplied values are ignored, stock
    // is decremented). For ad-hoc items leave inventoryItemId empty and
    // supply unitCost + the three account ids explicitly.
    inventoryItemId: z.string().uuid().optional(),
    unitCost: z.number().min(0).optional(),
    incomeAccountId: z.string().uuid().optional(),
    inventoryAccountId: z.string().uuid().optional(),
    cogsAccountId: z.string().uuid().optional(),
  })
  .refine(
    (item) =>
      item.inventoryItemId ||
      (item.unitCost !== undefined &&
        item.incomeAccountId &&
        item.inventoryAccountId &&
        item.cogsAccountId),
    {
      message:
        "Either inventoryItemId or (unitCost + incomeAccountId + inventoryAccountId + cogsAccountId) must be supplied",
    },
  );

export const writeOffBadDebtSchema = z.object({
  studentId: z.string().min(1),
  studentLabel: z.string().min(1),
  amount: moneyAmount,
  // Defaults to 5295 Bad Debt Expense.
  badDebtExpenseAccountId: optionalAccountId,
  // Defaults to 1131 Student Fees Receivable.
  receivableAccountId: optionalAccountId,
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const refundReceiptSchema = z.object({
  studentId: z.string().min(1),
  studentLabel: z.string().min(1),
  cashOrBankAccountId: z.string().uuid(),
  amount: moneyAmount,
  // Defaults to 4600 Refunds & Adjustments (contra-revenue). Pass 2120
  // (Fees Received in Advance) to refund an advance-collected fee instead.
  refundAccountId: optionalAccountId,
  // Original receipt's JournalEntry id — when set, the refund is linked back
  // via sourceType="RV" / sourceId so it surfaces on the receipt's audit trail.
  sourceReceiptId: z.string().uuid().optional(),
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const sellGoodsToStudentSchema = z
  .object({
    studentId: z.string().min(1),
    studentLabel: z.string().min(1),
    items: z.array(sellGoodsItemSchema).min(1),
    paymentMode: z.enum(["CASH", "CREDIT"]),
    cashOrBankAccountId: optionalAccountId,
    receivableAccountId: optionalAccountId,
    date: z.string().optional(),
    memo: z.string().optional(),
  })
  .refine((d) => d.paymentMode === "CREDIT" || !!d.cashOrBankAccountId, {
    message: "cashOrBankAccountId is required when paymentMode is CASH",
    path: ["cashOrBankAccountId"],
  });

export type AccountInput = z.infer<typeof accountSchema>;
export type AccountUpdateInput = z.infer<typeof accountUpdateSchema>;
export type QuickCreateExpenseAccountInput = z.infer<
  typeof quickCreateExpenseAccountSchema
>;
export type JournalInput = z.infer<typeof journalSchema>;
export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;
export type ListJournalEntriesQuery = z.infer<typeof listJournalEntriesQuerySchema>;
export type TrialBalanceQuery = z.infer<typeof trialBalanceQuerySchema>;
export type ProfitLossQuery = z.infer<typeof profitLossQuerySchema>;
export type BalanceSheetQuery = z.infer<typeof balanceSheetQuerySchema>;
export type AccountLedgerQuery = z.infer<typeof accountLedgerQuerySchema>;
export type PartyLedgerQuery = z.infer<typeof partyLedgerQuerySchema>;
export type PartyBalancesQuery = z.infer<typeof partyBalancesQuerySchema>;
export type BillStudentInput = z.infer<typeof billStudentSchema>;
export type StudentReceiptInput = z.infer<typeof studentReceiptSchema>;
export type ScholarshipInput = z.infer<typeof scholarshipSchema>;
export type VendorBillInput = z.infer<typeof vendorBillSchema>;
export type PayVendorInput = z.infer<typeof payVendorSchema>;
export type AccruePayrollInput = z.infer<typeof accruePayrollSchema>;
export type PayPayrollInput = z.infer<typeof payPayrollSchema>;
export type SellGoodsItemInput = z.infer<typeof sellGoodsItemSchema>;
export type SellGoodsToStudentInput = z.infer<typeof sellGoodsToStudentSchema>;
export type RefundReceiptInput = z.infer<typeof refundReceiptSchema>;
export type WriteOffBadDebtInput = z.infer<typeof writeOffBadDebtSchema>;
