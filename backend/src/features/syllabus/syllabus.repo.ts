import { Prisma } from "@prisma/client";
import {
  CreateSyllabusDto,
  ListSyllabiQueryDto,
  UnitDto,
  UpdateSyllabusDto,
} from "./syllabus.dto";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

type SubjectRecord = {
  _id: string;
  name?: string;
  code?: string;
};

export type SyllabusRecord = {
  _id: string;
  subjectId: string | SubjectRecord;
  classId: string;
  courseTitle: string;
  units: UnitDto[];
  academicYear?: string;
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
};

const normalizeUnits = (units: Prisma.JsonValue): UnitDto[] => {
  if (!Array.isArray(units)) {
    return [];
  }

  return units as unknown as UnitDto[];
};

const toSyllabusRecord = (row: {
  id: string;
  subjectId: string;
  classId: string;
  courseTitle: string;
  units: Prisma.JsonValue;
  academicYear: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  subject?: {
    id: string;
    name: string;
    code: string;
  };
}): SyllabusRecord => {
  return {
    _id: row.id,
    subjectId: row.subject
      ? {
          _id: row.subject.id,
          name: row.subject.name,
          code: row.subject.code,
        }
      : row.subjectId,
    classId: row.classId,
    courseTitle: row.courseTitle,
    units: normalizeUnits(row.units),
    academicYear: row.academicYear || "",
    isActive: row.isActive,
    createdBy: row.createdBy || undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

class SyllabusRepository {
  async findSubjectById(subjectId: string) {
    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      select: {
        id: true,
        name: true,
        code: true,
      },
    });

    if (!subject) {
      return null;
    }

    return {
      _id: subject.id,
      name: subject.name,
      code: subject.code,
    };
  }

  async findActiveBySubjectAndClass(
    subjectId: string,
    classId: string,
    excludeId?: string
  ) {
    return prisma.syllabus.findFirst({
      where: {
        subjectId,
        classId,
        isActive: true,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  async findById(id: string) {
    return prisma.syllabus.findUnique({
      where: { id },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });
  }

  async appendUnitsAndUpdate(
    syllabusId: string,
    units: UnitDto[],
    courseTitle: string,
    academicYear?: string
  ) {
    const existing = await prisma.syllabus.findUnique({
      where: { id: syllabusId },
    });

    if (!existing) {
      return null;
    }

    const mergedUnits = [...normalizeUnits(existing.units), ...units];

    const updated = await prisma.syllabus.update({
      where: { id: syllabusId },
      data: {
        units: mergedUnits as unknown as Prisma.InputJsonValue,
        courseTitle,
        ...(academicYear ? { academicYear } : {}),
      },
    });

    return toSyllabusRecord(updated);
  }

  async create(data: CreateSyllabusDto) {
    const created = await prisma.syllabus.create({
      data: {
        schoolId: getCurrentSchoolId(),
        subjectId: data.subjectId,
        classId: data.classId,
        courseTitle: data.courseTitle,
        units: data.units as unknown as Prisma.InputJsonValue,
        academicYear: data.academicYear || "",
        isActive: true,
        ...(data.createdBy ? { createdBy: data.createdBy } : {}),
      },
    });

    return toSyllabusRecord(created);
  }

  async updateById(id: string, data: UpdateSyllabusDto) {
    const updated = await prisma.syllabus.update({
      where: { id },
      data: {
        ...(data.subjectId !== undefined ? { subjectId: data.subjectId } : {}),
        ...(data.classId !== undefined ? { classId: data.classId } : {}),
        ...(data.courseTitle !== undefined ? { courseTitle: data.courseTitle } : {}),
        ...(data.units !== undefined
          ? { units: data.units as unknown as Prisma.InputJsonValue }
          : {}),
        ...(data.academicYear !== undefined ? { academicYear: data.academicYear } : {}),
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    return toSyllabusRecord(updated);
  }

  async softDeleteById(id: string) {
    return prisma.syllabus.update({
      where: { id },
      data: {
        isActive: false,
      },
    });
  }

  async permanentlyDeleteById(id: string) {
    return prisma.syllabus.delete({
      where: { id },
    });
  }

  async findAllActive(filters: ListSyllabiQueryDto) {
    const where: Prisma.SyllabusWhereInput = {
      isActive: true,
      ...(filters.subjectId ? { subjectId: filters.subjectId } : {}),
      ...(filters.classId ? { classId: filters.classId } : {}),
      ...(filters.search && filters.search.trim() !== ""
        ? {
            courseTitle: {
              contains: filters.search,
              mode: "insensitive",
            },
          }
        : {}),
    };

    const syllabi = await prisma.syllabus.findMany({
      where,
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return syllabi.map((row) => toSyllabusRecord(row));
  }
}

export const syllabusRepository = new SyllabusRepository();
