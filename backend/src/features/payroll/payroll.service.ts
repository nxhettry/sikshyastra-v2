import { AccountSubType, PartyType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import {
  DEFAULT_CODES,
  GeneralLedgerService,
  createServiceError,
  generalLedgerService,
  type ServiceError,
} from "../general-ledger/general-ledger.service";
import { GeneralLedgerRepo, generalLedgerRepo } from "../general-ledger/general-ledger.repo";
import type { JournalInput } from "../general-ledger/general-ledger.dto";
import type {
  BonusInput,
  BulkAccrualInput,
  BulkPayInput,
  CashMoveInput,
  PaySalaryInput,
  RecoverAdvanceInput,
  RunAccrualInput,
  SalaryProfileInput,
  StaffLedgerQuery,
} from "./payroll.dto";

export type { ServiceError };
export { createServiceError };

const round2 = (value: number) => Math.round(value * 100) / 100;

const TEACHER_SALARY_EXPENSE_CODE = "5211";
const NON_TEACHING_SALARY_EXPENSE_CODE = "5212";

const BS_MONTHS_EN = [
  "Baishakh",
  "Jestha",
  "Ashad",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
];

const bsMonthLabel = (bsYear: number, bsMonth: number) =>
  `${BS_MONTHS_EN[bsMonth - 1] ?? bsMonth} ${bsYear}`;

const STAFF_ROLE_EXCLUDE = ["student", "parent"];

async function resolveAccountId(
  repo: GeneralLedgerRepo,
  explicitId: string | undefined | null,
  defaultCode: string,
  label: string,
): Promise<string> {
  if (explicitId) {
    const account = await repo.findAccountById(explicitId);
    if (!account) throw createServiceError(`${label} account ${explicitId} not found`, 400);
    return account.id;
  }
  const account = await repo.findAccountByCode(defaultCode);
  if (!account) {
    throw createServiceError(
      `Default ${label} account (code ${defaultCode}) is missing — run "Load default chart" first`,
      400,
    );
  }
  return account.id;
}

class PayrollService {
  private async requireStaffUser(userId: string) {
    const schoolId = getCurrentSchoolId();
    const user = await prisma.user.findFirst({ where: { id: userId, schoolId } });
    if (!user) throw createServiceError("Staff member not found", 404);
    return user;
  }

  private async assertCashOrBank(accountId: string) {
    const account = await generalLedgerRepo.findAccountById(accountId);
    if (!account) throw createServiceError("Payment account not found", 400);
    if (account.subType !== AccountSubType.CASH && account.subType !== AccountSubType.BANK) {
      throw createServiceError(`Account "${account.name}" must be a Cash or Bank account`, 400);
    }
    return account;
  }

  async listStaffPayroll() {
    const schoolId = getCurrentSchoolId();
    const [staff, profiles, salaryPayableId, advanceReceivableId, loanReceivableId] =
      await Promise.all([
        prisma.user.findMany({
          where: { schoolId, role: { notIn: STAFF_ROLE_EXCLUDE }, isActive: true },
          orderBy: { fullname: "asc" },
          select: { id: true, fullname: true, role: true },
        }),
        prisma.staffSalaryProfile.findMany({ where: { schoolId } }),
        resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
        resolveAccountId(
          generalLedgerRepo,
          undefined,
          DEFAULT_CODES.staffAdvanceReceivable,
          "Staff advance receivable",
        ),
        resolveAccountId(
          generalLedgerRepo,
          undefined,
          DEFAULT_CODES.staffLoanReceivable,
          "Staff loan receivable",
        ),
      ]);

    const profileByUser = new Map(profiles.map((p) => [p.userId, p]));

    const [payableBalances, advanceBalances, loanBalances] = await Promise.all([
      generalLedgerService.partyBalances(PartyType.STAFF, { accountId: salaryPayableId }),
      generalLedgerService.partyBalances(PartyType.STAFF, { accountId: advanceReceivableId }),
      generalLedgerService.partyBalances(PartyType.STAFF, { accountId: loanReceivableId }),
    ]);
    const payableByUser = new Map(payableBalances.parties.map((p) => [p.partyId, p.balance]));
    const advanceByUser = new Map(advanceBalances.parties.map((p) => [p.partyId, p.balance]));
    const loanByUser = new Map(loanBalances.parties.map((p) => [p.partyId, p.balance]));

    return staff.map((user) => {
      const profile = profileByUser.get(user.id) ?? null;
      return {
        userId: user.id,
        fullname: user.fullname,
        role: user.role,
        monthlySalary: profile?.monthlySalary ?? 0,
        profile,
        // partyBalances reports debit - credit; Salary Payable is credit-normal, so negate it
        // back into a positive "amount owed to staff" figure.
        salaryPayable: round2(-(payableByUser.get(user.id) ?? 0)),
        advanceOutstanding: round2(advanceByUser.get(user.id) ?? 0),
        loanOutstanding: round2(loanByUser.get(user.id) ?? 0),
      };
    });
  }

  async getStaffPayrollDetail(userId: string) {
    const staff = await this.requireStaffUser(userId);
    const [profile, salaryPayableId, advanceReceivableId, loanReceivableId] = await Promise.all([
      prisma.staffSalaryProfile.findUnique({ where: { userId } }),
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
      resolveAccountId(
        generalLedgerRepo,
        undefined,
        DEFAULT_CODES.staffAdvanceReceivable,
        "Staff advance receivable",
      ),
      resolveAccountId(
        generalLedgerRepo,
        undefined,
        DEFAULT_CODES.staffLoanReceivable,
        "Staff loan receivable",
      ),
    ]);

    const [payableLines, advanceLines, loanLines] = await Promise.all([
      generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, userId, {
        accountId: salaryPayableId,
      }),
      generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, userId, {
        accountId: advanceReceivableId,
      }),
      generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, userId, {
        accountId: loanReceivableId,
      }),
    ]);

    return {
      userId: staff.id,
      fullname: staff.fullname,
      role: staff.role,
      profile,
      salaryPayable: round2(payableLines.reduce((sum, l) => sum + l.credit - l.debit, 0)),
      advanceOutstanding: round2(advanceLines.reduce((sum, l) => sum + l.debit - l.credit, 0)),
      loanOutstanding: round2(loanLines.reduce((sum, l) => sum + l.debit - l.credit, 0)),
    };
  }

  async getSalaryProfile(userId: string) {
    await this.requireStaffUser(userId);
    return prisma.staffSalaryProfile.findUnique({ where: { userId } });
  }

  async upsertSalaryProfile(userId: string, input: SalaryProfileInput) {
    const schoolId = getCurrentSchoolId();
    const staff = await this.requireStaffUser(userId);
    const data = {
      monthlySalary: input.monthlySalary,
      monthlyTds: input.monthlyTds ?? 0,
      monthlyEmployeePf: input.monthlyEmployeePf ?? 0,
      monthlyEmployeeSsf: input.monthlyEmployeeSsf ?? 0,
      monthlyEmployerPf: input.monthlyEmployerPf ?? 0,
      monthlyEmployerSsf: input.monthlyEmployerSsf ?? 0,
    };
    return prisma.staffSalaryProfile.upsert({
      where: { userId },
      create: { schoolId, userId: staff.id, ...data },
      update: data,
    });
  }

  async getAccrualBoard(bsYear: number, bsMonth: number) {
    const schoolId = getCurrentSchoolId();
    const [staff, profiles, periods, salaryPayableId] = await Promise.all([
      prisma.user.findMany({
        where: { schoolId, role: { notIn: STAFF_ROLE_EXCLUDE }, isActive: true },
        orderBy: { fullname: "asc" },
        select: { id: true, fullname: true, role: true },
      }),
      prisma.staffSalaryProfile.findMany({ where: { schoolId } }),
      prisma.payrollPeriod.findMany({ where: { schoolId, bsYear, bsMonth } }),
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
    ]);

    const profileByUser = new Map(profiles.map((p) => [p.userId, p]));
    const accruedUserIds = new Set(periods.map((p) => p.userId));
    const payableBalances = await generalLedgerService.partyBalances(PartyType.STAFF, {
      accountId: salaryPayableId,
    });
    const payableByUser = new Map(payableBalances.parties.map((p) => [p.partyId, p.balance]));

    return staff.map((user) => {
      const profile = profileByUser.get(user.id) ?? null;
      return {
        userId: user.id,
        fullname: user.fullname,
        role: user.role,
        monthlySalary: profile?.monthlySalary ?? 0,
        monthlyTds: profile?.monthlyTds ?? 0,
        monthlyEmployeePf: profile?.monthlyEmployeePf ?? 0,
        monthlyEmployeeSsf: profile?.monthlyEmployeeSsf ?? 0,
        monthlyEmployerPf: profile?.monthlyEmployerPf ?? 0,
        monthlyEmployerSsf: profile?.monthlyEmployerSsf ?? 0,
        alreadyAccrued: accruedUserIds.has(user.id),
        currentPayable: round2(-(payableByUser.get(user.id) ?? 0)),
      };
    });
  }

  async listPayrollPeriods(userId: string) {
    await this.requireStaffUser(userId);
    const schoolId = getCurrentSchoolId();
    return prisma.payrollPeriod.findMany({
      where: { schoolId, userId },
      orderBy: [{ bsYear: "desc" }, { bsMonth: "desc" }],
    });
  }

  async runAccrual(actorUserId: string | undefined, input: RunAccrualInput) {
    const schoolId = getCurrentSchoolId();
    const staff = await this.requireStaffUser(input.userId);
    const profile = await prisma.staffSalaryProfile.findUnique({ where: { userId: input.userId } });

    const gross = input.grossSalary ?? profile?.monthlySalary ?? 0;
    if (gross <= 0) {
      throw createServiceError(
        "Gross salary must be greater than zero — set a monthly salary or pass grossSalary",
        400,
      );
    }
    const tds = input.tds ?? profile?.monthlyTds ?? 0;
    const employeePf = input.employeePf ?? profile?.monthlyEmployeePf ?? 0;
    const employeeSsf = input.employeeSsf ?? profile?.monthlyEmployeeSsf ?? 0;
    const employerPf = input.employerPf ?? profile?.monthlyEmployerPf ?? 0;
    const employerSsf = input.employerSsf ?? profile?.monthlyEmployerSsf ?? 0;
    const net = round2(gross - tds - employeePf - employeeSsf);
    if (net < 0) {
      throw createServiceError(
        "Deductions (TDS + PF + SSF) exceed gross salary — net pay would be negative",
        400,
      );
    }

    return prisma.$transaction(async (tx) => {
      const existing = await tx.payrollPeriod.findUnique({
        where: {
          schoolId_userId_bsYear_bsMonth: {
            schoolId,
            userId: input.userId,
            bsYear: input.bsYear,
            bsMonth: input.bsMonth,
          },
        },
      });
      if (existing) {
        throw createServiceError(
          `${staff.fullname} was already accrued for ${bsMonthLabel(input.bsYear, input.bsMonth)} BS`,
          409,
        );
      }

      const txRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txRepo);

      const salaryExpenseDefaultCode =
        staff.role === "teacher" ? TEACHER_SALARY_EXPENSE_CODE : NON_TEACHING_SALARY_EXPENSE_CODE;

      const [salaryExpenseId, salaryPayableId, tdsPayableId, pfPayableId, ssfPayableId, pfExpenseId, ssfExpenseId] =
        await Promise.all([
          resolveAccountId(txRepo, input.salaryExpenseAccountId, salaryExpenseDefaultCode, "Salary expense"),
          resolveAccountId(txRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
          tds > 0
            ? resolveAccountId(txRepo, undefined, DEFAULT_CODES.tdsPayable, "TDS payable")
            : Promise.resolve<string | null>(null),
          employeePf + employerPf > 0
            ? resolveAccountId(txRepo, undefined, DEFAULT_CODES.pfPayable, "PF payable")
            : Promise.resolve<string | null>(null),
          employeeSsf + employerSsf > 0
            ? resolveAccountId(txRepo, undefined, DEFAULT_CODES.ssfPayable, "SSF payable")
            : Promise.resolve<string | null>(null),
          employerPf > 0
            ? resolveAccountId(txRepo, undefined, DEFAULT_CODES.pfContributionExpense, "PF contribution expense")
            : Promise.resolve<string | null>(null),
          employerSsf > 0
            ? resolveAccountId(txRepo, undefined, DEFAULT_CODES.ssfContributionExpense, "SSF contribution expense")
            : Promise.resolve<string | null>(null),
        ]);

      const staffParty = {
        partyType: PartyType.STAFF,
        partyId: staff.id,
        partyLabel: staff.fullname,
      } as const;

      const lines: JournalInput["lines"] = [
        { accountId: salaryExpenseId, debit: gross, credit: 0 },
        { accountId: salaryPayableId, debit: 0, credit: net, ...staffParty },
      ];
      if (tds > 0 && tdsPayableId) {
        lines.push({ accountId: tdsPayableId, debit: 0, credit: tds });
      }
      if (employeePf > 0 && pfPayableId) {
        lines.push({ accountId: pfPayableId, debit: 0, credit: employeePf, ...staffParty });
      }
      if (employeeSsf > 0 && ssfPayableId) {
        lines.push({ accountId: ssfPayableId, debit: 0, credit: employeeSsf, ...staffParty });
      }
      if (employerPf > 0 && pfExpenseId && pfPayableId) {
        lines.push({ accountId: pfExpenseId, debit: employerPf, credit: 0 });
        lines.push({ accountId: pfPayableId, debit: 0, credit: employerPf, ...staffParty });
      }
      if (employerSsf > 0 && ssfExpenseId && ssfPayableId) {
        lines.push({ accountId: ssfExpenseId, debit: employerSsf, credit: 0 });
        lines.push({ accountId: ssfPayableId, debit: 0, credit: employerSsf, ...staffParty });
      }

      const journalEntry = await txGl.createJournalEntry(actorUserId, {
        voucherType: "JV",
        date: input.date,
        memo: input.memo ?? `Salary accrual: ${staff.fullname} — ${bsMonthLabel(input.bsYear, input.bsMonth)} BS`,
        lines,
      });

      const period = await tx.payrollPeriod.create({
        data: {
          schoolId,
          userId: staff.id,
          bsYear: input.bsYear,
          bsMonth: input.bsMonth,
          grossSalary: gross,
          tds,
          employeePf,
          employeeSsf,
          employerPf,
          employerSsf,
          netPay: net,
          journalEntryId: journalEntry.id,
          createdById: actorUserId,
        },
      });

      return { period, journalEntry };
    });
  }

  async bulkAccrual(actorUserId: string | undefined, input: BulkAccrualInput) {
    const succeeded: Array<{ userId: string; journalEntryId: string; periodId: string }> = [];
    const skipped: Array<{ userId: string; reason: string }> = [];

    for (const item of input.entries) {
      try {
        const result = await this.runAccrual(actorUserId, {
          userId: item.userId,
          bsYear: input.bsYear,
          bsMonth: input.bsMonth,
          grossSalary: item.grossSalary,
          tds: item.tds,
          employeePf: item.employeePf,
          employeeSsf: item.employeeSsf,
          employerPf: item.employerPf,
          employerSsf: item.employerSsf,
          date: input.date,
        });
        succeeded.push({
          userId: item.userId,
          journalEntryId: result.journalEntry.id,
          periodId: result.period.id,
        });
      } catch (error) {
        skipped.push({
          userId: item.userId,
          reason: error instanceof Error ? error.message : "Failed to accrue",
        });
      }
    }

    return { succeeded, skipped };
  }

  async reverseAccrual(actorUserId: string | undefined, periodId: string) {
    const schoolId = getCurrentSchoolId();
    const period = await prisma.payrollPeriod.findFirst({ where: { id: periodId, schoolId } });
    if (!period) throw createServiceError("Payroll period not found", 404);

    const reversingEntry = await generalLedgerService.reverseJournalEntry(
      actorUserId,
      period.journalEntryId,
    );
    await prisma.payrollPeriod.delete({ where: { id: period.id } });
    return reversingEntry;
  }

  async paySalary(actorUserId: string | undefined, input: PaySalaryInput) {
    const staff = await this.requireStaffUser(input.userId);
    const [salaryPayableId] = await Promise.all([
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
      this.assertCashOrBank(input.paymentAccountId),
    ]);

    const payableLines = await generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, staff.id, {
      accountId: salaryPayableId,
    });
    const outstanding = round2(payableLines.reduce((sum, l) => sum + l.credit - l.debit, 0));

    const staffParty = {
      partyType: PartyType.STAFF,
      partyId: staff.id,
      partyLabel: staff.fullname,
    } as const;

    const lines: JournalInput["lines"] = [];
    if (round2(input.amount) > outstanding + 0.01) {
      if (!input.allowOverpay) {
        throw createServiceError(
          `Payment amount (${input.amount}) exceeds outstanding salary payable balance (${outstanding}) for ${staff.fullname}`,
          409,
        );
      }
      const advanceReceivableId = await resolveAccountId(
        generalLedgerRepo,
        undefined,
        DEFAULT_CODES.staffAdvanceReceivable,
        "Staff advance receivable",
      );
      const clearedPayable = Math.max(outstanding, 0);
      const excess = round2(input.amount - clearedPayable);
      if (clearedPayable > 0) {
        lines.push({ accountId: salaryPayableId, debit: clearedPayable, credit: 0, ...staffParty });
      }
      lines.push({
        accountId: advanceReceivableId,
        debit: excess,
        credit: 0,
        ...staffParty,
        description: "Overpayment recorded as advance",
      });
    } else {
      lines.push({ accountId: salaryPayableId, debit: input.amount, credit: 0, ...staffParty });
    }
    lines.push({ accountId: input.paymentAccountId, debit: 0, credit: input.amount });

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Salary paid: ${staff.fullname}`,
      reference: input.reference,
      lines,
    });
  }

  async bulkPay(actorUserId: string | undefined, input: BulkPayInput) {
    await this.assertCashOrBank(input.paymentAccountId);
    const salaryPayableId = await resolveAccountId(
      generalLedgerRepo,
      undefined,
      DEFAULT_CODES.salaryPayable,
      "Salary payable",
    );

    const succeeded: Array<{ userId: string; amount: number; journalEntryId: string }> = [];
    const skipped: Array<{ userId: string; reason: string }> = [];

    for (const item of input.entries) {
      try {
        const staff = await this.requireStaffUser(item.userId);
        const payableLines = await generalLedgerRepo.findJournalLinesForParty(
          PartyType.STAFF,
          staff.id,
          { accountId: salaryPayableId },
        );
        const outstanding = round2(payableLines.reduce((sum, l) => sum + l.credit - l.debit, 0));
        const amount = round2(Math.min(item.amount, Math.max(outstanding, 0)));
        if (amount <= 0) {
          skipped.push({ userId: item.userId, reason: "No outstanding salary payable" });
          continue;
        }

        const entry = await generalLedgerService.createJournalEntry(actorUserId, {
          voucherType: "PV",
          date: input.date,
          memo: input.memo ?? `Salary paid: ${staff.fullname}`,
          lines: [
            {
              accountId: salaryPayableId,
              debit: amount,
              credit: 0,
              partyType: PartyType.STAFF,
              partyId: staff.id,
              partyLabel: staff.fullname,
            },
            { accountId: input.paymentAccountId, debit: 0, credit: amount },
          ],
        });
        succeeded.push({ userId: item.userId, amount, journalEntryId: entry.id });
      } catch (error) {
        skipped.push({
          userId: item.userId,
          reason: error instanceof Error ? error.message : "Failed to pay",
        });
      }
    }

    return { succeeded, skipped };
  }

  async recordBonus(actorUserId: string | undefined, input: BonusInput) {
    const staff = await this.requireStaffUser(input.userId);
    const [bonusExpenseId, salaryPayableId] = await Promise.all([
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.bonusExpense, "Bonus expense"),
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
    ]);

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Bonus: ${staff.fullname}`,
      lines: [
        { accountId: bonusExpenseId, debit: input.amount, credit: 0 },
        {
          accountId: salaryPayableId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.STAFF,
          partyId: staff.id,
          partyLabel: staff.fullname,
        },
      ],
    });
  }

  async giveAdvance(actorUserId: string | undefined, input: CashMoveInput) {
    const staff = await this.requireStaffUser(input.userId);
    await this.assertCashOrBank(input.paymentAccountId);
    const advanceReceivableId = await resolveAccountId(
      generalLedgerRepo,
      undefined,
      DEFAULT_CODES.staffAdvanceReceivable,
      "Staff advance receivable",
    );

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Advance given: ${staff.fullname}`,
      lines: [
        {
          accountId: advanceReceivableId,
          debit: input.amount,
          credit: 0,
          partyType: PartyType.STAFF,
          partyId: staff.id,
          partyLabel: staff.fullname,
        },
        { accountId: input.paymentAccountId, debit: 0, credit: input.amount },
      ],
    });
  }

  async recoverAdvance(actorUserId: string | undefined, input: RecoverAdvanceInput) {
    const staff = await this.requireStaffUser(input.userId);
    const [salaryPayableId, advanceReceivableId] = await Promise.all([
      resolveAccountId(generalLedgerRepo, undefined, DEFAULT_CODES.salaryPayable, "Salary payable"),
      resolveAccountId(
        generalLedgerRepo,
        undefined,
        DEFAULT_CODES.staffAdvanceReceivable,
        "Staff advance receivable",
      ),
    ]);

    const advanceLines = await generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, staff.id, {
      accountId: advanceReceivableId,
    });
    const outstandingAdvance = round2(advanceLines.reduce((sum, l) => sum + l.debit - l.credit, 0));
    if (round2(input.amount) > outstandingAdvance + 0.01) {
      throw createServiceError(
        `Recovery amount (${input.amount}) exceeds outstanding advance (${outstandingAdvance}) for ${staff.fullname}`,
        409,
      );
    }

    const staffParty = {
      partyType: PartyType.STAFF,
      partyId: staff.id,
      partyLabel: staff.fullname,
    } as const;

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Advance recovered from salary: ${staff.fullname}`,
      lines: [
        { accountId: salaryPayableId, debit: input.amount, credit: 0, ...staffParty },
        { accountId: advanceReceivableId, debit: 0, credit: input.amount, ...staffParty },
      ],
    });
  }

  async giveLoan(actorUserId: string | undefined, input: CashMoveInput) {
    const staff = await this.requireStaffUser(input.userId);
    await this.assertCashOrBank(input.paymentAccountId);
    const loanReceivableId = await resolveAccountId(
      generalLedgerRepo,
      undefined,
      DEFAULT_CODES.staffLoanReceivable,
      "Staff loan receivable",
    );

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Loan given: ${staff.fullname}`,
      lines: [
        {
          accountId: loanReceivableId,
          debit: input.amount,
          credit: 0,
          partyType: PartyType.STAFF,
          partyId: staff.id,
          partyLabel: staff.fullname,
        },
        { accountId: input.paymentAccountId, debit: 0, credit: input.amount },
      ],
    });
  }

  async repayLoan(actorUserId: string | undefined, input: CashMoveInput) {
    const staff = await this.requireStaffUser(input.userId);
    await this.assertCashOrBank(input.paymentAccountId);
    const loanReceivableId = await resolveAccountId(
      generalLedgerRepo,
      undefined,
      DEFAULT_CODES.staffLoanReceivable,
      "Staff loan receivable",
    );

    const loanLines = await generalLedgerRepo.findJournalLinesForParty(PartyType.STAFF, staff.id, {
      accountId: loanReceivableId,
    });
    const outstandingLoan = round2(loanLines.reduce((sum, l) => sum + l.debit - l.credit, 0));
    if (round2(input.amount) > outstandingLoan + 0.01) {
      throw createServiceError(
        `Repayment amount (${input.amount}) exceeds outstanding loan (${outstandingLoan}) for ${staff.fullname}`,
        409,
      );
    }

    return generalLedgerService.createJournalEntry(actorUserId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Loan repayment: ${staff.fullname}`,
      lines: [
        { accountId: input.paymentAccountId, debit: input.amount, credit: 0 },
        {
          accountId: loanReceivableId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.STAFF,
          partyId: staff.id,
          partyLabel: staff.fullname,
        },
      ],
    });
  }

  async getMyPayroll(userId: string) {
    const [detail, periods] = await Promise.all([
      this.getStaffPayrollDetail(userId),
      this.listPayrollPeriods(userId),
    ]);
    return { ...detail, periods };
  }

  async getStaffLedger(userId: string, query: StaffLedgerQuery) {
    await this.requireStaffUser(userId);
    return generalLedgerService.partyLedger(PartyType.STAFF, userId, query);
  }
}

export const payrollService = new PayrollService();
