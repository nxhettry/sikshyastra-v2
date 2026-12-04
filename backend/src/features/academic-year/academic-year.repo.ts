import prisma from "../../lib/prisma";

const academicYearModel = (prisma as unknown as { academicYear: any }).academicYear;

export type AcademicYearRecord = {
  id: string;
  title: string;
  englishStartDate: Date;
  englishEndDate: Date;
  nepaliStartDate: unknown;
  nepaliEndDate: unknown;
  status: "active" | "upcoming" | "completed";
  isDefault: boolean;
  description: string | null;
  feeRules: string[];
  admissionStartDate: Date | null;
  admissionEndDate: Date | null;
  admissionNepaliStartDate: unknown;
  admissionNepaliEndDate: unknown;
  createdBy: string;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AcademicYearCreateInput = {
  title: string;
  englishStartDate: Date;
  englishEndDate: Date;
  nepaliStartDate: unknown;
  nepaliEndDate: unknown;
  status: "active" | "upcoming" | "completed";
  isDefault: boolean;
  description: string;
  admissionStartDate?: Date;
  admissionEndDate?: Date;
  admissionNepaliStartDate?: unknown;
  admissionNepaliEndDate?: unknown;
  createdBy: string;
  updatedBy?: string;
};

class AcademicYearRepository {
  async findByTitle(title: string) {
    return academicYearModel.findFirst({
      where: {
        title,
      },
    }) as Promise<AcademicYearRecord | null>;
  }

  async findDefaultYear() {
    return academicYearModel.findFirst({
      where: {
        isDefault: true,
      },
    }) as Promise<AcademicYearRecord | null>;
  }

  async findOverlappingByDates(startDate: Date, endDate: Date, excludeId?: string) {
    return academicYearModel.findFirst({
      where: {
        englishStartDate: {
          lte: endDate,
        },
        englishEndDate: {
          gte: startDate,
        },
        ...(excludeId
          ? {
              id: {
                not: excludeId,
              },
            }
          : {}),
      },
    }) as Promise<AcademicYearRecord | null>;
  }

  async create(data: AcademicYearCreateInput) {
    return academicYearModel.create({
      data,
    }) as Promise<AcademicYearRecord>;
  }

  async updateStatuses(now: Date) {
    await academicYearModel.updateMany({
      where: {
        englishStartDate: {
          gt: now,
        },
      },
      data: {
        status: "upcoming",
      },
    });

    await academicYearModel.updateMany({
      where: {
        englishStartDate: {
          lte: now,
        },
        englishEndDate: {
          gte: now,
        },
      },
      data: {
        status: "active",
      },
    });

    await academicYearModel.updateMany({
      where: {
        englishEndDate: {
          lt: now,
        },
      },
      data: {
        status: "completed",
      },
    });
  }

  async findById(id: string) {
    return academicYearModel.findUnique({ where: { id } }) as Promise<AcademicYearRecord | null>;
  }

  async updateById(id: string, data: Record<string, unknown>) {
    return academicYearModel.update({ where: { id }, data }) as Promise<AcademicYearRecord>;
  }

  async deleteById(id: string) {
    return academicYearModel.delete({ where: { id } }) as Promise<AcademicYearRecord>;
  }

  async countBatchesByAcademicYearId(academicYearId: string) {
    return prisma.batch.count({ where: { academicYearId, isActive: true } }) as Promise<number>;
  }

  async findMany(where: Record<string, unknown>) {
    return academicYearModel.findMany({
      where,
      orderBy: {
        englishStartDate: "desc",
      },
    }) as Promise<AcademicYearRecord[]>;
  }
}

export const academicYearRepository = new AcademicYearRepository();
