import { z } from "zod";

const moneyAmount = z.number().positive();
const nonNegativeAmount = z.number().min(0);
const bsYear = z.number().int().min(1990).max(2200);
const bsMonth = z.number().int().min(1).max(12);
const optionalAccountId = z.string().uuid().optional();

export const salaryProfileSchema = z.object({
  monthlySalary: nonNegativeAmount,
  monthlyTds: nonNegativeAmount.optional(),
  monthlyEmployeePf: nonNegativeAmount.optional(),
  monthlyEmployeeSsf: nonNegativeAmount.optional(),
  monthlyEmployerPf: nonNegativeAmount.optional(),
  monthlyEmployerSsf: nonNegativeAmount.optional(),
});

export const runAccrualSchema = z.object({
  userId: z.string().min(1),
  bsYear,
  bsMonth,
  grossSalary: moneyAmount.optional(),
  tds: nonNegativeAmount.optional(),
  employeePf: nonNegativeAmount.optional(),
  employeeSsf: nonNegativeAmount.optional(),
  employerPf: nonNegativeAmount.optional(),
  employerSsf: nonNegativeAmount.optional(),
  salaryExpenseAccountId: optionalAccountId,
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const bulkAccrualEntrySchema = z.object({
  userId: z.string().min(1),
  grossSalary: moneyAmount.optional(),
  tds: nonNegativeAmount.optional(),
  employeePf: nonNegativeAmount.optional(),
  employeeSsf: nonNegativeAmount.optional(),
  employerPf: nonNegativeAmount.optional(),
  employerSsf: nonNegativeAmount.optional(),
});

export const bulkAccrualSchema = z
  .object({
    bsYear,
    bsMonth,
    date: z.string().optional(),
    entries: z.array(bulkAccrualEntrySchema).min(1),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const entry of data.entries) {
      if (seen.has(entry.userId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate userId ${entry.userId} in entries`,
          path: ["entries"],
        });
      }
      seen.add(entry.userId);
    }
  });

export const paySalarySchema = z.object({
  userId: z.string().min(1),
  amount: moneyAmount,
  paymentAccountId: z.string().uuid(),
  allowOverpay: z.boolean().optional(),
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const bulkPayEntrySchema = z.object({
  userId: z.string().min(1),
  amount: moneyAmount,
});

export const bulkPaySchema = z
  .object({
    paymentAccountId: z.string().uuid(),
    date: z.string().optional(),
    memo: z.string().optional(),
    entries: z.array(bulkPayEntrySchema).min(1),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const entry of data.entries) {
      if (seen.has(entry.userId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate userId ${entry.userId} in entries`,
          path: ["entries"],
        });
      }
      seen.add(entry.userId);
    }
  });

export const bonusSchema = z.object({
  userId: z.string().min(1),
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const cashMoveSchema = z.object({
  userId: z.string().min(1),
  amount: moneyAmount,
  paymentAccountId: z.string().uuid(),
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const recoverAdvanceSchema = z.object({
  userId: z.string().min(1),
  amount: moneyAmount,
  date: z.string().optional(),
  memo: z.string().optional(),
});

export const accrualBoardQuerySchema = z.object({
  bsYear: z.coerce.number().int().min(1990).max(2200),
  bsMonth: z.coerce.number().int().min(1).max(12),
});

export const staffLedgerQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export type SalaryProfileInput = z.infer<typeof salaryProfileSchema>;
export type RunAccrualInput = z.infer<typeof runAccrualSchema>;
export type BulkAccrualInput = z.infer<typeof bulkAccrualSchema>;
export type PaySalaryInput = z.infer<typeof paySalarySchema>;
export type BulkPayInput = z.infer<typeof bulkPaySchema>;
export type BonusInput = z.infer<typeof bonusSchema>;
export type CashMoveInput = z.infer<typeof cashMoveSchema>;
export type RecoverAdvanceInput = z.infer<typeof recoverAdvanceSchema>;
export type AccrualBoardQuery = z.infer<typeof accrualBoardQuerySchema>;
export type StaffLedgerQuery = z.infer<typeof staffLedgerQuerySchema>;
