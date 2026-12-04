import prisma from "../../lib/prisma";

// See general-ledger.repo.ts for why Db is derived from the actual exported
// client rather than the generic Prisma/PrismaClient types.
type Db = typeof prisma;

const assetInclude = {
  assetAccount: { select: { id: true, name: true, code: true } },
  depreciationAccount: { select: { id: true, name: true, code: true } },
  acquisitionJournalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
  disposalJournalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
} as const;

export class AssetRepo {
  constructor(private readonly db: Db = prisma) {}

  findAssetById(id: string) {
    return this.db.asset.findUnique({ where: { id }, include: assetInclude });
  }

  findAssetByTag(tag: string) {
    return this.db.asset.findFirst({ where: { tag } });
  }

  findAssetsByTags(tags: string[]) {
    if (tags.length === 0) return Promise.resolve([]);
    return this.db.asset.findMany({ where: { tag: { in: tags } }, select: { tag: true } });
  }

  listAssets(filters?: { status?: "ACTIVE" | "DISPOSED"; category?: string; search?: string }) {
    return this.db.asset.findMany({
      where: {
        ...(filters?.status ? { status: filters.status } : {}),
        ...(filters?.category ? { category: filters.category } : {}),
        ...(filters?.search
          ? {
              OR: [
                { name: { contains: filters.search, mode: "insensitive" } },
                { tag: { contains: filters.search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: assetInclude,
      orderBy: { acquisitionDate: "desc" },
    });
  }

  listActiveAssets() {
    return this.db.asset.findMany({ where: { status: "ACTIVE" } });
  }

  /** Batched per-asset accumulated depreciation, for the list view. */
  sumDepreciationForAssets(assetIds: string[]) {
    if (assetIds.length === 0) return Promise.resolve([]);
    return this.db.assetDepreciationEntry.groupBy({
      by: ["assetId"],
      where: { assetId: { in: assetIds } },
      _sum: { amount: true },
    });
  }

  async sumDepreciationForAsset(assetId: string) {
    const result = await this.db.assetDepreciationEntry.aggregate({
      where: { assetId },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }

  listDepreciationEntriesForAsset(assetId: string) {
    return this.db.assetDepreciationEntry.findMany({
      where: { assetId },
      include: { journalEntry: { select: { id: true, voucherNumber: true } } },
      orderBy: { periodEnd: "asc" },
    });
  }
}

export const assetRepo = new AssetRepo();
