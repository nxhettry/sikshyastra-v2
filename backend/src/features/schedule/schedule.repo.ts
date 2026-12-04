import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

const scheduleModel = (prisma as unknown as { schedule: any }).schedule;

export type TeacherLite = {
  id: string;
  fullname: string;
  email: string | null;
};

export type SubjectLite = {
  id: string;
  name: string;
  code: string;
  classId: string;
};

export type ClassLite = {
  id: string;
  name: string;
  grade: string;
};

export type ScheduleRecord = {
  id: string;
  teacherId: string;
  academicYear: string | null;
  semester: string | null;
  weeklySchedule: Prisma.JsonValue;
  assignedBy: string;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  isActive: boolean;
  notes: string | null;
  totalHoursPerWeek: number | null;
  createdAt: Date;
  updatedAt: Date;
  teacher: TeacherLite | null;
};

export type ScheduleCreateInput = {
  teacherId: string;
  academicYear: string | null;
  semester: string | null;
  weeklySchedule: Prisma.InputJsonValue;
  assignedBy: string;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  isActive: boolean;
  notes: string | null;
  totalHoursPerWeek: number;
};

export type ScheduleUpdateInput = {
  teacherId: string;
  academicYear: string | null;
  semester: string | null;
  weeklySchedule: Prisma.InputJsonValue;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  isActive: boolean;
  notes: string | null;
  totalHoursPerWeek: number;
};

class ScheduleRepository {
  async findUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullname: true,
        email: true,
        role: true,
      },
    });
  }

  async findSubjectsByIds(subjectIds: string[]) {
    if (subjectIds.length === 0) {
      return [] as SubjectLite[];
    }

    return prisma.subject.findMany({
      where: {
        id: {
          in: subjectIds,
        },
      },
      select: {
        id: true,
        name: true,
        code: true,
        classId: true,
      },
    });
  }

  async findClassesByIds(classIds: string[]) {
    if (classIds.length === 0) {
      return [] as ClassLite[];
    }

    return prisma.class.findMany({
      where: {
        id: {
          in: classIds,
        },
      },
      select: {
        id: true,
        name: true,
        grade: true,
      },
    });
  }

  async findAllActiveSchedules(excludeScheduleId?: string) {
    return scheduleModel.findMany({
      where: {
        isActive: true,
        ...(excludeScheduleId ? { id: { not: excludeScheduleId } } : {}),
      },
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
      orderBy: {
        effectiveFrom: "desc",
      },
    }) as Promise<ScheduleRecord[]>;
  }

  async findActiveByTeacher(teacherId: string, excludeScheduleId?: string) {
    return scheduleModel.findMany({
      where: {
        teacherId,
        isActive: true,
        ...(excludeScheduleId ? { id: { not: excludeScheduleId } } : {}),
      },
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
      orderBy: {
        effectiveFrom: "desc",
      },
    }) as Promise<ScheduleRecord[]>;
  }

  async create(data: ScheduleCreateInput) {
    return scheduleModel.create({
      data,
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
    }) as Promise<ScheduleRecord>;
  }

  async findMany(where: Record<string, unknown>) {
    return scheduleModel.findMany({
      where,
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
      orderBy: {
        effectiveFrom: "desc",
      },
    }) as Promise<ScheduleRecord[]>;
  }

  async findById(id: string) {
    return scheduleModel.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
    }) as Promise<ScheduleRecord | null>;
  }

  async updateById(id: string, data: ScheduleUpdateInput) {
    return scheduleModel.update({
      where: { id },
      data,
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
    }) as Promise<ScheduleRecord>;
  }

  async softDeleteById(id: string) {
    return scheduleModel.update({
      where: { id },
      data: {
        isActive: false,
      },
    }) as Promise<ScheduleRecord>;
  }

  async permanentlyDeleteById(id: string) {
    return scheduleModel.delete({
      where: { id },
    }) as Promise<ScheduleRecord>;
  }
}

export const scheduleRepository = new ScheduleRepository();
