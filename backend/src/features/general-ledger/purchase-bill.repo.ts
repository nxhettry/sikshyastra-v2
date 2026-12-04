import type { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

const purchaseBillInclude = {
  vendor: { select: { id: true, name: true, panVatNumber: true, phone: true } },
  journalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
  lines: {
    include: {
      item: { select: { id: true, code: true, name: true, unitOfMeasure: true } },
      account: { select: { id: true, name: true, code: true } },
      movement: { select: { id: true, batchId: true } },
    },
  },
} as const;

export class PurchaseBillRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(
    fn: (repo: PurchaseBillRepo) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => fn(new PurchaseBillRepo(tx as unknown as Db)));
  }

  createBill(data: Prisma.PurchaseBillCreateArgs["data"]) {
    return this.db.purchaseBill.create({ data, include: purchaseBillInclude });
  }

  findBillById(id: string) {
    return this.db.purchaseBill.findUnique({
      where: { id },
      include: purchaseBillInclude,
    });
  }

  listBills(filters?: { vendorId?: string; fromDate?: Date; toDate?: Date }) {
    return this.db.purchaseBill.findMany({
      where: {
        ...(filters?.vendorId ? { vendorId: filters.vendorId } : {}),
        ...(filters?.fromDate || filters?.toDate
          ? {
              billDate: {
                ...(filters.fromDate ? { gte: filters.fromDate } : {}),
                ...(filters.toDate ? { lte: filters.toDate } : {}),
              },
            }
          : {}),
      },
      include: purchaseBillInclude,
      orderBy: { billDate: "desc" },
    });
  }
}

export const purchaseBillRepo = new PurchaseBillRepo();
