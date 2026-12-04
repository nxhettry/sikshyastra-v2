import prisma from "../../lib/prisma";

const placementModel = (prisma as unknown as { batchPlacement: any }).batchPlacement;

export type PlacementStatus = "ACTIVE" | "COMPLETED" | "GRADUATED";

export type BatchPlacementRecord = {
  id: string;
  schoolId: string;
  batchId: string;
  termId: string;
  classId: string;
  status: PlacementStatus;
  rolloverRunId: string | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type BatchPlacementCreateInput = {
  batchId: string;
  termId: string;
  classId: string;
  status?: PlacementStatus;
  rolloverRunId?: string | null;
  createdBy?: string | null;
};

class PlacementRepository {
  async findByBatchAndTerm(batchId: string, termId: string) {
    return placementModel.findFirst({
      where: { batchId, termId },
    }) as Promise<BatchPlacementRecord | null>;
  }

  async findById(id: string) {
    return placementModel.findUnique({ where: { id } }) as Promise<BatchPlacementRecord | null>;
  }

  async findByTerm(termId: string) {
    return placementModel.findMany({
      where: { termId },
      orderBy: { createdAt: "asc" },
    }) as Promise<BatchPlacementRecord[]>;
  }

  async findByBatch(batchId: string) {
    return placementModel.findMany({
      where: { batchId },
      orderBy: { createdAt: "asc" },
    }) as Promise<BatchPlacementRecord[]>;
  }

  async findByClassAndTerm(classId: string, termId: string) {
    return placementModel.findMany({ where: { classId, termId } }) as Promise<BatchPlacementRecord[]>;
  }

  async findByRolloverRun(rolloverRunId: string) {
    return placementModel.findMany({ where: { rolloverRunId } }) as Promise<BatchPlacementRecord[]>;
  }

  /**
   * Relies on the (schoolId, batchId, termId) unique constraint rather than a
   * read-then-write, so two concurrent rollover commits cannot both create the
   * same cell. Returns the existing row unchanged when there is one.
   */
  async upsertCell(input: BatchPlacementCreateInput) {
    const existing = await this.findByBatchAndTerm(input.batchId, input.termId);
    if (existing) return existing;

    try {
      return (await placementModel.create({ data: input })) as BatchPlacementRecord;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "P2002") {
        const raced = await this.findByBatchAndTerm(input.batchId, input.termId);
        if (raced) return raced;
      }
      throw error;
    }
  }

  async updateById(id: string, data: Partial<BatchPlacementCreateInput>) {
    return placementModel.update({ where: { id }, data }) as Promise<BatchPlacementRecord>;
  }

  async deleteByRolloverRun(rolloverRunId: string) {
    return placementModel.deleteMany({ where: { rolloverRunId } }) as Promise<{ count: number }>;
  }
}

export const placementRepository = new PlacementRepository();
