import type { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

export interface BatchConsumption {
  batchId: string;
  quantity: number;
  unitCost: number;
}

export interface FifoConsumptionResult {
  consumed: BatchConsumption[];
  totalCost: number;
  // > 0 when the tracked batches didn't have enough quantity remaining to
  // satisfy the request — signals data drift between quantityOnHand and the
  // sum of batch.quantityRemaining. Callers turn this into a 400.
  shortfall: number;
}

const EPSILON = 0.0001;

// FIFO cost layer bookkeeping shared by every inventory write path
// (Purchase Bill receipts, the legacy quick-receive endpoint, sellGoodsToStudent
// issues, and adjustInventory). Kept separate from InventoryRepo/GeneralLedgerRepo
// so it can be imported by both without creating a dependency cycle.
export class InventoryBatchRepo {
  constructor(private readonly db: Db = prisma) {}

  async withTransaction<T>(
    fn: (repo: InventoryBatchRepo) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => fn(new InventoryBatchRepo(tx as unknown as Db)));
  }

  createBatch(data: Prisma.InventoryBatchCreateArgs["data"]) {
    return this.db.inventoryBatch.create({ data });
  }

  listBatchesForItem(itemId: string, filters?: { openOnly?: boolean }) {
    return this.db.inventoryBatch.findMany({
      where: {
        itemId,
        ...(filters?.openOnly ? { quantityRemaining: { gt: EPSILON } } : {}),
      },
      orderBy: [{ receivedDate: "asc" }, { createdAt: "asc" }],
    });
  }

  // Consumes `quantityNeeded` units of `itemId` oldest-batch-first, decrementing
  // each batch's quantityRemaining as it goes. Mutates immediately (not a dry
  // run) — callers run this inside a transaction they can still roll back.
  async consumeFifo(itemId: string, quantityNeeded: number): Promise<FifoConsumptionResult> {
    const batches = await this.db.inventoryBatch.findMany({
      where: { itemId, quantityRemaining: { gt: EPSILON } },
      orderBy: [{ receivedDate: "asc" }, { createdAt: "asc" }],
    });

    let remaining = quantityNeeded;
    const consumed: BatchConsumption[] = [];
    for (const batch of batches) {
      if (remaining <= EPSILON) break;
      const take = Math.min(batch.quantityRemaining, remaining);
      if (take <= EPSILON) continue;
      await this.db.inventoryBatch.update({
        where: { id: batch.id },
        data: { quantityRemaining: { decrement: take } },
      });
      consumed.push({ batchId: batch.id, quantity: take, unitCost: batch.unitCost });
      remaining -= take;
    }

    const totalCost = consumed.reduce((sum, c) => sum + c.quantity * c.unitCost, 0);
    return { consumed, totalCost, shortfall: Math.max(0, remaining) };
  }

  // Weighted average across every batch that still has stock remaining. Purely
  // a derived/cached figure — FIFO consumption never reads it for costing,
  // it exists so InventoryItem.averageCost keeps the list-page display working.
  async computeAverageCost(itemId: string): Promise<number> {
    const batches = await this.db.inventoryBatch.findMany({
      where: { itemId, quantityRemaining: { gt: EPSILON } },
      select: { quantityRemaining: true, unitCost: true },
    });
    const remainingQty = batches.reduce((sum, b) => sum + b.quantityRemaining, 0);
    if (remainingQty <= EPSILON) return 0;
    const totalValue = batches.reduce(
      (sum, b) => sum + b.quantityRemaining * b.unitCost,
      0,
    );
    return totalValue / remainingQty;
  }
}

export const inventoryBatchRepo = new InventoryBatchRepo();
