import prisma from "../../lib/prisma";

// Cast pattern matches every other repo touching a tenant-scoped model
// (see school-feature.repo.ts, academic-year.repo.ts) — the tenant-scoping
// client extension's type no longer structurally matches the generated
// PrismaClient model delegates closely enough for direct property access to
// stay under TS's comparison depth limit on some models.
const fiscalYearModel = (prisma as unknown as { fiscalYear: any }).fiscalYear;

export type FiscalYearRecord = {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  isCurrent: boolean;
  status: "upcoming" | "active" | "closed";
  closedAt: Date | null;
  createdBy: string;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type FiscalYearCreateInput = {
  title: string;
  startDate: Date;
  endDate: Date;
  status: "upcoming" | "active";
  isCurrent: boolean;
  createdBy: string;
};

class FiscalYearRepository {
  async findByTitle(title: string) {
    return fiscalYearModel.findFirst({ where: { title } }) as Promise<FiscalYearRecord | null>;
  }

  async findCurrent() {
    return fiscalYearModel.findFirst({ where: { isCurrent: true } }) as Promise<FiscalYearRecord | null>;
  }

  async findOverlappingByDates(startDate: Date, endDate: Date, excludeId?: string) {
    return fiscalYearModel.findFirst({
      where: {
        startDate: { lte: endDate },
        endDate: { gte: startDate },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    }) as Promise<FiscalYearRecord | null>;
  }

  async create(data: FiscalYearCreateInput) {
    return fiscalYearModel.create({ data }) as Promise<FiscalYearRecord>;
  }

  async findById(id: string) {
    return fiscalYearModel.findUnique({ where: { id } }) as Promise<FiscalYearRecord | null>;
  }

  async updateById(id: string, data: Record<string, unknown>) {
    return fiscalYearModel.update({ where: { id }, data }) as Promise<FiscalYearRecord>;
  }

  // Flips isCurrent off on whatever previously held it and on for `id`, in
  // one transaction — the partial unique index (FiscalYear_schoolId_isCurrent_unique)
  // is the actual backstop, but doing it inside $transaction avoids a
  // needless P2002 round-trip on the common case.
  async setCurrent(id: string) {
    await prisma.$transaction([
      fiscalYearModel.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } }),
      fiscalYearModel.update({ where: { id }, data: { isCurrent: true } }),
    ]);
    return this.findById(id);
  }

  async findMany(where: Record<string, unknown> = {}) {
    return fiscalYearModel.findMany({
      where,
      orderBy: { startDate: "desc" },
    }) as Promise<FiscalYearRecord[]>;
  }

  async countLedgerEntries(fiscalYearId: string) {
    return (prisma as unknown as { accountingLedgerEntry: any }).accountingLedgerEntry.count({
      where: { fiscalYearId },
    }) as Promise<number>;
  }
}

export const fiscalYearRepository = new FiscalYearRepository();
