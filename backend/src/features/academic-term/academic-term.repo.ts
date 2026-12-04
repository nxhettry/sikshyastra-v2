import prisma from "../../lib/prisma";

const termModel = (prisma as unknown as { academicTerm: any }).academicTerm;

export type TermType = "FULL_YEAR" | "SEMESTER" | "TRIMESTER";
export type TermStatus = "planned" | "active" | "closed";

export type AcademicTermRecord = {
  id: string;
  schoolId: string;
  academicYearId: string;
  name: string;
  sequence: number;
  termType: TermType;
  startDate: Date;
  endDate: Date;
  status: TermStatus;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AcademicTermCreateInput = {
  academicYearId: string;
  name: string;
  sequence: number;
  termType: TermType;
  startDate: Date;
  endDate: Date;
  status?: TermStatus;
  createdBy?: string | null;
};

class AcademicTermRepository {
  async findByYear(academicYearId: string) {
    return termModel.findMany({
      where: { academicYearId },
      orderBy: { sequence: "asc" },
    }) as Promise<AcademicTermRecord[]>;
  }

  async findById(id: string) {
    return termModel.findUnique({ where: { id } }) as Promise<AcademicTermRecord | null>;
  }

  async findBySequence(academicYearId: string, sequence: number) {
    return termModel.findFirst({
      where: { academicYearId, sequence },
    }) as Promise<AcademicTermRecord | null>;
  }

  async countByYear(academicYearId: string) {
    return termModel.count({ where: { academicYearId } }) as Promise<number>;
  }

  async createMany(inputs: AcademicTermCreateInput[]) {
    return termModel.createMany({ data: inputs, skipDuplicates: true }) as Promise<{ count: number }>;
  }

  async create(input: AcademicTermCreateInput) {
    return termModel.create({ data: input }) as Promise<AcademicTermRecord>;
  }

  async updateById(id: string, data: Partial<AcademicTermCreateInput> & { updatedBy?: string }) {
    return termModel.update({ where: { id }, data }) as Promise<AcademicTermRecord>;
  }

  async deleteById(id: string) {
    return termModel.delete({ where: { id } }) as Promise<AcademicTermRecord>;
  }
}

export const academicTermRepository = new AcademicTermRepository();
