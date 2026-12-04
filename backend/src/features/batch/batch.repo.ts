import prisma from "../../lib/prisma";

const batchModel = (prisma as unknown as { batch: any }).batch;

export type BatchRecord = {
  id: string;
  name: string;
  courseId: string | null;
  academicYearId: string;
  academicYear: string;
  description: string | null;
  isActive: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type BatchCreateInput = {
  name: string;
  courseId: string;
  academicYearId: string;
  academicYear: string;
  description: string | null;
  isActive: boolean;
  createdBy: string | null;
  updatedBy: string | null;
};

class BatchRepository {
  async create(data: BatchCreateInput) {
    return batchModel.create({
      data,
    }) as Promise<BatchRecord>;
  }

  async findExistingByNameAndAcademicYearId(name: string, academicYearId: string) {
    return batchModel.findFirst({
      where: {
        academicYearId,
        name: {
          equals: name,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
      },
    }) as Promise<{ id: string } | null>;
  }

  async findMany(where: Record<string, unknown>) {
    return batchModel.findMany({
      where,
      orderBy: [{ academicYear: "desc" }, { name: "asc" }],
    }) as Promise<BatchRecord[]>;
  }

  async findById(id: string) {
    return batchModel.findUnique({ where: { id } }) as Promise<BatchRecord | null>;
  }

  async updateById(id: string, data: Partial<BatchCreateInput & { academicYearId: string }>) {
    return batchModel.update({ where: { id }, data }) as Promise<BatchRecord>;
  }

  async softDeleteById(id: string) {
    return batchModel.update({ where: { id }, data: { isActive: false } }) as Promise<BatchRecord>;
  }

  async countClassesByBatchId(batchId: string) {
    const classModel = (prisma as unknown as { class: any }).class;
    return classModel.count({ where: { batchId, isActive: true } }) as Promise<number>;
  }

  async countEnrollmentsByBatchId(batchId: string) {
    return prisma.studentEnrollment.count({ where: { batchId } });
  }

  async findCourseById(courseId: string) {
    return prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, isActive: true },
    });
  }

  async findExistingByNameAndAcademicYearIdExcludeId(name: string, academicYearId: string, excludeId: string) {
    return batchModel.findFirst({
      where: {
        academicYearId,
        id: { not: excludeId },
        name: { equals: name, mode: "insensitive" },
      },
      select: { id: true },
    }) as Promise<{ id: string } | null>;
  }

  async findAcademicYearById(academicYearId: string) {
    return prisma.academicYear.findUnique({
      where: { id: academicYearId },
      select: {
        id: true,
        title: true,
      },
    });
  }
}

export const batchRepository = new BatchRepository();
