import { Prisma } from "@prisma/client";
import { SubjectDto, UpdateSubjectDto } from "./subject.dto";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

const normalizeGrades = (grades?: string[]) => {
  if (!grades) {
    return [];
  }

  return Array.from(
    new Set(
      grades
        .map((grade) => grade.trim())
        .filter(Boolean)
    )
  );
};

class SubjectRepository {
  async findCodeInClass(code: string, classId: string, excludeId?: string) {
    return prisma.subject.findFirst({
      where: {
        classId,
        code: {
          equals: code,
          mode: "insensitive",
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  async findNameInClass(name: string, classId: string, excludeId?: string) {
    return prisma.subject.findFirst({
      where: {
        classId,
        name: {
          equals: name,
          mode: "insensitive",
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  async create(data: SubjectDto & { code: string }) {
    return prisma.subject.create({
      data: {
        schoolId: getCurrentSchoolId(),
        name: data.name.trim(),
        code: data.code.toUpperCase().trim(),
        classId: data.classId,
        category: data.category,
        description: data.description?.trim() || "",
        credits: data.credits ?? 0,
        isCompulsory: data.isCompulsory ?? true,
        grades: normalizeGrades(data.grades),
        totalHours: data.totalHours ?? 0,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findMany(where: Prisma.SubjectWhereInput) {
    return prisma.subject.findMany({
      where,
      orderBy: { name: "asc" },
    });
  }

  async findById(id: string) {
    return prisma.subject.findUnique({ where: { id } });
  }

  async updateById(id: string, data: UpdateSubjectDto & { code?: string }) {
    return prisma.subject.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.code !== undefined ? { code: data.code.toUpperCase().trim() } : {}),
        ...(data.classId !== undefined ? { classId: data.classId } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.description !== undefined ? { description: data.description.trim() } : {}),
        ...(data.credits !== undefined ? { credits: data.credits } : {}),
        ...(data.isCompulsory !== undefined ? { isCompulsory: data.isCompulsory } : {}),
        ...(data.grades !== undefined ? { grades: normalizeGrades(data.grades) } : {}),
        ...(data.totalHours !== undefined ? { totalHours: data.totalHours } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  }

  async softDeleteById(id: string) {
    return prisma.subject.update({
      where: { id },
      data: {
        isActive: false,
      },
    });
  }

  async permanentlyDeleteById(id: string) {
    return prisma.subject.delete({
      where: { id },
    });
  }
}

export const subjectRepository = new SubjectRepository();
