import type { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

export class VendorRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(fn: (repo: VendorRepo) => Promise<T>): Promise<T> {
    return prisma.$transaction(async (tx) => fn(new VendorRepo(tx as unknown as Db)));
  }

  createVendor(data: Prisma.VendorCreateArgs["data"]) {
    return this.db.vendor.create({ data });
  }

  updateVendor(id: string, data: Prisma.VendorUpdateArgs["data"]) {
    return this.db.vendor.update({ where: { id }, data });
  }

  deleteVendor(id: string) {
    return this.db.vendor.delete({ where: { id } });
  }

  findVendorById(id: string) {
    return this.db.vendor.findUnique({ where: { id } });
  }

  findVendorByName(name: string, excludeId?: string) {
    return this.db.vendor.findFirst({
      where: {
        name,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  listVendors(filters?: { activeOnly?: boolean; search?: string }) {
    return this.db.vendor.findMany({
      where: {
        ...(filters?.activeOnly ? { isActive: true } : {}),
        ...(filters?.search
          ? { name: { contains: filters.search, mode: "insensitive" } }
          : {}),
      },
      orderBy: { name: "asc" },
    });
  }

  countPurchaseBillsForVendor(vendorId: string) {
    return this.db.purchaseBill.count({ where: { vendorId } });
  }

  countExpenseEntriesForVendor(vendorId: string) {
    return this.db.expenseEntry.count({ where: { vendorId } });
  }

  // ---------------------------------------------------------------------------
  // AP bill-level payment tracking — see ap-ledger-balance.ts.
  // ---------------------------------------------------------------------------

  /** Every CREDIT-mode bill for this vendor — the only ones that ever enter AP. */
  async findCreditBillsForVendor(vendorId: string) {
    const [purchaseBills, expenseEntries] = await Promise.all([
      this.db.purchaseBill.findMany({
        where: { vendorId, paymentMode: "CREDIT" },
        select: { id: true, billNumber: true, billDate: true, totalAmount: true },
      }),
      this.db.expenseEntry.findMany({
        where: { vendorId, paymentMode: "CREDIT" },
        select: { id: true, entryNumber: true, entryDate: true, totalAmount: true },
      }),
    ]);

    return [
      ...purchaseBills.map((b) => ({
        billType: "PURCHASE_BILL" as const,
        billId: b.id,
        label: b.billNumber,
        date: b.billDate,
        total: b.totalAmount,
      })),
      ...expenseEntries.map((e) => ({
        billType: "EXPENSE_ENTRY" as const,
        billId: e.id,
        label: e.entryNumber,
        date: e.entryDate,
        total: e.totalAmount,
      })),
    ];
  }

  findAllocationsForVendor(vendorId: string) {
    return this.db.vendorPaymentAllocation.findMany({
      where: { vendorId },
      select: { billType: true, purchaseBillId: true, expenseEntryId: true, amount: true },
    });
  }

  createAllocations(
    rows: Prisma.VendorPaymentAllocationCreateManyInput[],
  ) {
    return this.db.vendorPaymentAllocation.createMany({ data: rows });
  }
}

export const vendorRepo = new VendorRepo();
