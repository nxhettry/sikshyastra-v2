import { AccountSubType, AccountType, PartyType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { createServiceError } from "./service-error";
import type {
  CreateExpenseEntryInput,
  ExpenseEntryLineInput,
  ListExpenseEntriesQuery,
} from "./expense-entry.dto";
import { ExpenseEntryRepo, expenseEntryRepo } from "./expense-entry.repo";
import { GeneralLedgerRepo, generalLedgerRepo } from "./general-ledger.repo";
import { DEFAULT_CODES, GeneralLedgerService } from "./general-ledger.service";
import type { JournalInput } from "./general-ledger.dto";
import { VendorService, vendorService } from "./vendor.service";

export class ExpenseEntryService {
  constructor(
    private readonly repo: ExpenseEntryRepo = expenseEntryRepo,
    private readonly glRepo: GeneralLedgerRepo = generalLedgerRepo,
    private readonly vendors: VendorService = vendorService,
  ) {}

  async createExpenseEntry(userId: string | undefined, input: CreateExpenseEntryInput) {
    const vendor = input.vendorId
      ? await this.vendors.requireActiveVendor(input.vendorId)
      : null;

    // Validate every line's account up front before touching anything.
    type ResolvedLine = { input: ExpenseEntryLineInput; amount: number };
    const resolvedLines: ResolvedLine[] = [];
    for (const line of input.lines) {
      const account = await this.glRepo.findAccountById(line.accountId);
      if (!account) {
        throw createServiceError(`Account ${line.accountId} not found`, 400);
      }
      const isFixedAsset =
        account.type === AccountType.ASSET && account.subType === AccountSubType.FIXED_ASSET;
      if (account.type !== AccountType.EXPENSE && !isFixedAsset) {
        throw createServiceError(
          `Account "${account.name}" must be an Expense or Fixed Asset account (got ${account.type}${account.subType ? `/${account.subType}` : ""})`,
          400,
        );
      }
      resolvedLines.push({ input: line, amount: line.amount });
    }

    const subTotal = resolvedLines.reduce((sum, l) => sum + l.amount, 0);
    if (subTotal <= 0) {
      throw createServiceError("Expense entry total must be positive", 400);
    }
    const vatAmount = input.isVatBill
      ? Math.round(subTotal * (input.vatRate / 100) * 100) / 100
      : 0;
    const totalAmount = subTotal + vatAmount;

    // Resolve the payment side up front, same recipe as PurchaseBillService.
    let apId: string | undefined;
    if (input.paymentMode === "CREDIT") {
      if (!vendor) {
        throw createServiceError(
          "vendorId is required when paymentMode is CREDIT",
          400,
        );
      }
      apId = await this.resolveAccountId(
        input.payableAccountId,
        DEFAULT_CODES.accountsPayable,
        "Accounts payable",
      );
    } else {
      if (!input.cashOrBankAccountId) {
        throw createServiceError(
          "cashOrBankAccountId is required when paymentMode is CASH",
          400,
        );
      }
      const cash = await this.glRepo.findAccountById(input.cashOrBankAccountId);
      if (!cash) throw createServiceError("Cash/Bank account not found", 400);
      if (cash.subType !== AccountSubType.CASH && cash.subType !== AccountSubType.BANK) {
        throw createServiceError(
          `Account "${cash.name}" must be a Cash or Bank account`,
          400,
        );
      }
    }

    let vatAccountId: string | undefined;
    if (input.isVatBill && vatAmount > 0) {
      vatAccountId = await this.resolveAccountId(
        input.vatAccountId,
        DEFAULT_CODES.vatInputCredit,
        "VAT Input Tax Credit",
      );
    }

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txGlRepo);

      const entryDate = new Date(input.entryDate);
      const memo =
        input.memo ?? `Expense entry ${input.entryNumber}${vendor ? ` — ${vendor.name}` : ""}`;

      const glLines: JournalInput["lines"] = resolvedLines.map((line) => ({
        accountId: line.input.accountId,
        debit: line.amount,
        credit: 0,
        description: line.input.description,
      }));

      if (vatAccountId && vatAmount > 0) {
        glLines.push({
          accountId: vatAccountId,
          debit: vatAmount,
          credit: 0,
          description: `VAT @ ${input.vatRate}% on ${input.entryNumber}`,
        });
      }

      glLines.push(
        input.paymentMode === "CREDIT"
          ? {
              accountId: apId as string,
              debit: 0,
              credit: totalAmount,
              partyType: PartyType.VENDOR,
              partyId: (vendor as NonNullable<typeof vendor>).id,
              partyLabel: (vendor as NonNullable<typeof vendor>).name,
            }
          : {
              accountId: input.cashOrBankAccountId as string,
              debit: 0,
              credit: totalAmount,
            },
      );

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: input.paymentMode === "CREDIT" ? "PUV" : "PV",
        date: input.entryDate,
        memo,
        reference: input.reference,
        sourceType: "expense_entry",
        lines: glLines,
      });

      const expenseEntry = await tx.expenseEntry.create({
        data: {
          schoolId: getCurrentSchoolId(),
          entryNumber: input.entryNumber,
          vendorId: vendor?.id,
          entryDate,
          isVatBill: input.isVatBill,
          vatRate: input.vatRate,
          subTotal,
          vatAmount,
          totalAmount,
          paymentMode: input.paymentMode,
          cashOrBankAccountId: input.paymentMode === "CASH" ? input.cashOrBankAccountId : undefined,
          payableAccountId: input.paymentMode === "CREDIT" ? apId : undefined,
          vatAccountId,
          memo: input.memo,
          reference: input.reference,
          attachmentUrl: input.attachmentUrl,
          attachmentName: input.attachmentName,
          attachmentType: input.attachmentType,
          attachmentSize: input.attachmentSize,
          journalEntryId: journalEntry.id,
          createdById: userId,
          lines: {
            // schoolId omitted — ExpenseEntryLine's FK to ExpenseEntry is
            // composite ([schoolId, expenseEntryId]), so Prisma derives it
            // from the parent; see createJournalEntry in general-ledger.service.ts
            // for why passing it here would break.
            create: resolvedLines.map((line) => ({
              accountId: line.input.accountId,
              description: line.input.description,
              amount: line.amount,
            })),
          },
        },
        include: {
          vendor: { select: { id: true, name: true } },
          journalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
          lines: true,
        },
      });

      return { expenseEntry, journalEntry };
    });
  }

  async getExpenseEntry(id: string) {
    const entry = await this.repo.findEntryById(id);
    if (!entry) throw createServiceError("Expense entry not found", 404);
    return entry;
  }

  listExpenseEntries(query: ListExpenseEntriesQuery) {
    return this.repo.listEntries({
      vendorId: query.vendorId,
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
    });
  }

  private async resolveAccountId(
    explicitId: string | undefined,
    defaultCode: string,
    label: string,
  ): Promise<string> {
    if (explicitId) {
      const account = await this.glRepo.findAccountById(explicitId);
      if (!account) {
        throw createServiceError(`${label} account ${explicitId} not found`, 400);
      }
      return account.id;
    }
    const account = await this.glRepo.findAccountByCode(defaultCode);
    if (!account) {
      throw createServiceError(
        `Default ${label} account (code ${defaultCode}) is missing — run "Load default chart" first`,
        400,
      );
    }
    return account.id;
  }
}

export const expenseEntryService = new ExpenseEntryService();
