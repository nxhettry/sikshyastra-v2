import type { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

const expenseEntryInclude = {
  vendor: { select: { id: true, name: true, panVatNumber: true, phone: true } },
  journalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
  lines: {
    include: {
      account: { select: { id: true, name: true, code: true } },
    },
  },
} as const;

export class ExpenseEntryRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(
    fn: (repo: ExpenseEntryRepo) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => fn(new ExpenseEntryRepo(tx as unknown as Db)));
  }

  createEntry(data: Prisma.ExpenseEntryCreateArgs["data"]) {
    return this.db.expenseEntry.create({ data, include: expenseEntryInclude });
  }

  findEntryById(id: string) {
    return this.db.expenseEntry.findUnique({
      where: { id },
      include: expenseEntryInclude,
    });
  }

  listEntries(filters?: { vendorId?: string; fromDate?: Date; toDate?: Date }) {
    return this.db.expenseEntry.findMany({
      where: {
        ...(filters?.vendorId ? { vendorId: filters.vendorId } : {}),
        ...(filters?.fromDate || filters?.toDate
          ? {
              entryDate: {
                ...(filters.fromDate ? { gte: filters.fromDate } : {}),
                ...(filters.toDate ? { lte: filters.toDate } : {}),
              },
            }
          : {}),
      },
      include: expenseEntryInclude,
      orderBy: { entryDate: "desc" },
    });
  }
}

export const expenseEntryRepo = new ExpenseEntryRepo();
