import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

const classModel = (prisma as unknown as { class: any }).class;
const subjectModel = (prisma as unknown as { subject: any }).subject;
const userModel = (prisma as unknown as { user: any }).user;

export type ClassRecord = {
  id: string;
  name: string;
  grade: string;
  academicYear: string;
  batchId: string | null;
  capacity: number;
  classTeacher: string | null;
  description: string | null;
  parentClass: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type SubjectLite = {
  id: string;
  classId: string;
  name: string;
  code: string;
  category: string;
  isCompulsory: boolean;
};

export type UserLite = {
  id: string;
  fullname: string;
  email: string | null;
};

export type ParentClassLite = {
  id: string;
  name: string;
  grade: string;
};

export type ClassCreateInput = {
  name: string;
  grade: string;
  academicYear: string;
  batchId: string | null;
  capacity: number;
  classTeacher: string | null;
  description: string | null;
  parentClass: string | null;
  isActive: boolean;
};

export type ClassUpdateInput = Partial<ClassCreateInput>;

class ClassRepository {
  async create(data: ClassCreateInput) {
    return classModel.create({
      data,
    }) as Promise<ClassRecord>;
  }

  async findById(id: string) {
    return classModel.findUnique({
      where: { id },
    }) as Promise<ClassRecord | null>;
  }

  async findMany(where: Record<string, unknown>) {
    return classModel.findMany({
      where,
      orderBy: [{ grade: "asc" }, { name: "asc" }],
    }) as Promise<ClassRecord[]>;
  }

  async findNameConflict(input: {
    name: string;
    grade: string;
    academicYear: string;
    batchId: string | null;
    parentClass: string | null;
    excludeId?: string;
  }) {
    return classModel.findFirst({
      where: {
        name: {
          equals: input.name,
          mode: "insensitive",
        },
        grade: input.grade,
        academicYear: input.academicYear,
        batchId: input.batchId,
        parentClass: input.parentClass,
        ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
      },
    }) as Promise<ClassRecord | null>;
  }

  async updateById(id: string, data: ClassUpdateInput) {
    return classModel.update({
      where: { id },
      data,
    }) as Promise<ClassRecord>;
  }

  async softDeleteById(id: string) {
    return classModel.update({
      where: { id },
      data: {
        isActive: false,
      },
    }) as Promise<ClassRecord>;
  }

  async softDeleteSectionsByParentId(parentClassId: string) {
    return classModel.updateMany({
      where: {
        parentClass: parentClassId,
      },
      data: {
        isActive: false,
      },
    }) as Promise<Prisma.BatchPayload>;
  }

  async countSectionsByParentId(parentClassId: string) {
    return classModel.count({
      where: {
        parentClass: parentClassId,
      },
    }) as Promise<number>;
  }

  async permanentlyDeleteById(id: string) {
    return classModel.delete({
      where: { id },
    }) as Promise<ClassRecord>;
  }

  async findSubjectsByClassIds(classIds: string[]) {
    if (classIds.length === 0) {
      return [] as SubjectLite[];
    }

    return subjectModel.findMany({
      where: {
        classId: {
          in: classIds,
        },
      },
      select: {
        id: true,
        classId: true,
        name: true,
        code: true,
        category: true,
        isCompulsory: true,
      },
      orderBy: {
        name: "asc",
      },
    }) as Promise<SubjectLite[]>;
  }

  async findUsersByIds(userIds: string[]) {
    if (userIds.length === 0) {
      return [] as UserLite[];
    }

    return userModel.findMany({
      where: {
        id: {
          in: userIds,
        },
      },
      select: {
        id: true,
        fullname: true,
        email: true,
      },
    }) as Promise<UserLite[]>;
  }

  async findParentsByIds(parentClassIds: string[]) {
    if (parentClassIds.length === 0) {
      return [] as ParentClassLite[];
    }

    return classModel.findMany({
      where: {
        id: {
          in: parentClassIds,
        },
      },
      select: {
        id: true,
        name: true,
        grade: true,
      },
    }) as Promise<ParentClassLite[]>;
  }
}

export const classRepository = new ClassRepository();
