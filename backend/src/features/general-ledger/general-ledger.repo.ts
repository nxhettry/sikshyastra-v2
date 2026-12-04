import type { AccountSubType, AccountType, PartyType, Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import { nextVoucherNumber } from "../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId as resolveCurrentFiscalYearIdFor } from "../../lib/current-fiscal-year";

// The tenant-scoping client extension changes the nominal type of both the
// root client and its $transaction callback client, so they no longer
// structurally match the base `PrismaClient`/`Prisma.TransactionClient`
// types. Both are still the same client family at runtime — derive Db from
// the actual exported client instead of the generic Prisma types.
type Db = typeof prisma;

export class GeneralLedgerRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(
    fn: (repo: GeneralLedgerRepo, tx: any) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) =>
      fn(new GeneralLedgerRepo(tx as unknown as Db), tx),
    );
  }

  countAccounts() {
    return this.db.account.count();
  }

  createAccount(data: Prisma.AccountCreateArgs["data"], includeParent = true) {
    return this.db.account.create({
      data,
      include: includeParent
        ? { parent: { select: { id: true, name: true, code: true } } }
        : undefined,
    });
  }

  findAccountByCode(code: string, excludeId?: string) {
    return this.db.account.findFirst({
      where: {
        code,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  findAccountById(
    id: string,
    options?: { includeParent?: boolean; includeChildren?: boolean },
  ) {
    const include = {
      ...(options?.includeParent
        ? { parent: { select: { id: true, name: true, code: true } } }
        : {}),
      ...(options?.includeChildren
        ? {
            children: {
              select: { id: true, name: true, code: true, type: true, isActive: true },
            },
          }
        : {}),
    };

    return this.db.account.findUnique({
      where: { id },
      include: Object.keys(include).length > 0 ? include : undefined,
    });
  }

  listAccounts(filters: {
    type?: AccountType;
    subType?: AccountSubType;
    activeOnly?: boolean;
    flat?: boolean;
  }) {
    return this.db.account.findMany({
      where: {
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.subType ? { subType: filters.subType } : {}),
        ...(filters.activeOnly ? { isActive: true } : {}),
      },
      include: {
        parent: { select: { id: true, name: true, code: true } },
        children: filters.flat
          ? false
          : { select: { id: true, name: true, code: true } },
        // Cheap even on the flat list (one aggregate, no extra row data) —
        // lets callers flag "this is a rollup/header account" in pickers
        // without fetching the full children array.
        _count: { select: { children: true } },
      },
      orderBy: { code: "asc" },
    });
  }

  updateAccount(id: string, data: Prisma.AccountUpdateArgs["data"]) {
    return this.db.account.update({
      where: { id },
      data,
      include: { parent: { select: { id: true, name: true, code: true } } },
    });
  }

  deleteAccount(id: string) {
    return this.db.account.delete({ where: { id } });
  }

  findChildAccount(parentId: string) {
    return this.db.account.findFirst({ where: { parentId } });
  }

  findChildAccounts(parentId: string) {
    return this.db.account.findMany({
      where: { parentId },
      select: { id: true, code: true },
    });
  }

  findJournalLineForAccount(accountId: string) {
    return this.db.journalLine.findFirst({ where: { accountId } });
  }

  findJournalLinesForAccountBalance(accountId: string) {
    return this.db.journalLine.findMany({
      where: { accountId },
      select: { debit: true, credit: true },
    });
  }

  findAccountsByIds(accountIds: string[]) {
    return this.db.account.findMany({
      where: { id: { in: accountIds } },
    });
  }

  getNextVoucherNumber(schoolId: string, voucherType: string) {
    return nextVoucherNumber(this.db, schoolId, voucherType);
  }

  resolveCurrentFiscalYearId() {
    return resolveCurrentFiscalYearIdFor(this.db);
  }

  createJournalEntry(data: Prisma.JournalEntryCreateArgs["data"]) {
    return this.db.journalEntry.create({
      data,
      include: {
        lines: {
          include: {
            account: { select: { id: true, name: true, code: true, type: true } },
          },
        },
      },
    });
  }

  findJournalEntryById(id: string) {
    return this.db.journalEntry.findUnique({
      where: { id },
      include: {
        lines: {
          include: {
            account: { select: { id: true, name: true, code: true, type: true } },
          },
        },
      },
    });
  }

  findJournalEntryWithLines(id: string) {
    return this.db.journalEntry.findUnique({
      where: { id },
      include: { lines: true },
    });
  }

  updateJournalEntry(id: string, data: Prisma.JournalEntryUpdateArgs["data"]) {
    return this.db.journalEntry.update({ where: { id }, data });
  }

  listJournalEntries(filters: {
    voucherType?: string;
    fromDate?: Date;
    toDate?: Date;
    accountId?: string;
  }) {
    const { voucherType, fromDate, toDate, accountId } = filters;

    const accountFilter = accountId
      ? { lines: { some: { accountId } } }
      : {};

    return this.db.journalEntry.findMany({
      where: {
        ...(voucherType ? { voucherType } : {}),
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
              },
            }
          : {}),
        ...accountFilter,
      },
      include: {
        lines: {
          include: {
            account: { select: { id: true, name: true, code: true, type: true } },
          },
        },
      },
      orderBy: { date: "desc" },
    });
  }

  findAccountsByType(type: AccountType) {
    return this.db.account.findMany({
      where: { type, isActive: true },
    });
  }

  findAccountsByTypes(types: AccountType[]) {
    return this.db.account.findMany({
      where: { type: { in: types }, isActive: true },
      orderBy: { code: "asc" },
    });
  }

  findActiveAccounts() {
    return this.db.account.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    });
  }

  findJournalLinesForLedger(dateFilter?: { lte?: Date }) {
    return this.db.journalLine.findMany({
      where: {
        ...(dateFilter ? { journalEntry: { date: dateFilter } } : {}),
      },
      include: { account: true },
    });
  }

  findJournalLinesForAccountIds(
    accountIds: string[],
    dateFilter?: { gte?: Date; lte?: Date },
  ) {
    return this.db.journalLine.findMany({
      where: {
        accountId: { in: accountIds },
        ...(dateFilter ? { journalEntry: { date: dateFilter } } : {}),
      },
    });
  }

  findJournalLinesForAccountLedger(
    accountId: string,
    dateFilter?: { gte?: Date; lte?: Date },
  ) {
    return this.db.journalLine.findMany({
      where: {
        accountId,
        ...(dateFilter ? { journalEntry: { date: dateFilter } } : {}),
      },
      include: {
        journalEntry: {
          select: {
            voucherNumber: true,
            date: true,
            memo: true,
            narration: true,
            sourceType: true,
            sourceId: true,
          },
        },
      },
      orderBy: { journalEntry: { date: "asc" } },
    });
  }

  findJournalLinesForParty(
    partyType: PartyType,
    partyId: string,
    filter?: { fromDate?: Date; toDate?: Date; accountId?: string },
  ) {
    const dateFilter =
      filter?.fromDate || filter?.toDate
        ? {
            ...(filter.fromDate ? { gte: filter.fromDate } : {}),
            ...(filter.toDate ? { lte: filter.toDate } : {}),
          }
        : undefined;

    return this.db.journalLine.findMany({
      where: {
        partyType,
        partyId,
        ...(filter?.accountId ? { accountId: filter.accountId } : {}),
        ...(dateFilter ? { journalEntry: { date: dateFilter } } : {}),
      },
      include: {
        account: {
          select: { id: true, code: true, name: true, type: true, subType: true },
        },
        journalEntry: {
          select: {
            id: true,
            voucherNumber: true,
            voucherType: true,
            date: true,
            memo: true,
            narration: true,
            sourceType: true,
            sourceId: true,
            isReversed: true,
          },
        },
      },
      orderBy: { journalEntry: { date: "asc" } },
    });
  }

  sumJournalLinesForPartyBefore(
    partyType: PartyType,
    partyId: string,
    beforeDate: Date,
    accountId?: string,
  ) {
    return this.db.journalLine.aggregate({
      where: {
        partyType,
        partyId,
        ...(accountId ? { accountId } : {}),
        journalEntry: { date: { lt: beforeDate } },
      },
      _sum: { debit: true, credit: true },
    });
  }

  findPartyBalances(
    partyType: PartyType,
    filter?: { asOfDate?: Date; accountId?: string },
  ) {
    const dateFilter = filter?.asOfDate ? { lte: filter.asOfDate } : undefined;

    return this.db.journalLine.groupBy({
      by: ["partyId", "partyLabel", "accountId"],
      where: {
        partyType,
        partyId: { not: null },
        ...(filter?.accountId ? { accountId: filter.accountId } : {}),
        ...(dateFilter ? { journalEntry: { date: dateFilter } } : {}),
      },
      _sum: { debit: true, credit: true },
    });
  }
}

export const generalLedgerRepo = new GeneralLedgerRepo();
