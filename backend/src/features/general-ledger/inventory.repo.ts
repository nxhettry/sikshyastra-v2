import type { InventoryMovementType, Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

const itemAccountsSelect = {
  id: true,
  name: true,
  code: true,
  type: true,
} as const;

const itemInclude = {
  stockAccount: { select: itemAccountsSelect },
  cogsAccount: { select: itemAccountsSelect },
  salesAccount: { select: itemAccountsSelect },
} as const;

export class InventoryRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(
    fn: (repo: InventoryRepo) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => fn(new InventoryRepo(tx as unknown as Db)));
  }

  createItem(data: Prisma.InventoryItemCreateArgs["data"]) {
    return this.db.inventoryItem.create({
      data,
      include: itemInclude,
    });
  }

  updateItem(id: string, data: Prisma.InventoryItemUpdateArgs["data"]) {
    return this.db.inventoryItem.update({
      where: { id },
      data,
      include: itemInclude,
    });
  }

  deleteItem(id: string) {
    return this.db.inventoryItem.delete({ where: { id } });
  }

  findItemById(id: string) {
    return this.db.inventoryItem.findUnique({
      where: { id },
      include: itemInclude,
    });
  }

  findItemByCode(code: string, excludeId?: string) {
    return this.db.inventoryItem.findFirst({
      where: {
        code,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  listItems(filters?: { activeOnly?: boolean }) {
    return this.db.inventoryItem.findMany({
      where: {
        ...(filters?.activeOnly ? { isActive: true } : {}),
      },
      include: itemInclude,
      orderBy: { code: "asc" },
    });
  }

  countMovementsForItem(itemId: string) {
    return this.db.inventoryMovement.count({ where: { itemId } });
  }

  createMovement(data: Prisma.InventoryMovementCreateArgs["data"]) {
    return this.db.inventoryMovement.create({ data });
  }

  listMovements(itemId: string, filters?: { fromDate?: Date; toDate?: Date }) {
    return this.db.inventoryMovement.findMany({
      where: {
        itemId,
        ...(filters?.fromDate || filters?.toDate
          ? {
              date: {
                ...(filters.fromDate ? { gte: filters.fromDate } : {}),
                ...(filters.toDate ? { lte: filters.toDate } : {}),
              },
            }
          : {}),
      },
      include: {
        journalEntry: {
          select: {
            id: true,
            voucherNumber: true,
            voucherType: true,
          },
        },
      },
      orderBy: { date: "asc" },
    });
  }

}

export const inventoryRepo = new InventoryRepo();

export type { InventoryMovementType };
