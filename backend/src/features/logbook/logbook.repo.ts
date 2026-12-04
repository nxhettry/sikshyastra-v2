import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";

const logbookModel = (prisma as unknown as { logbook: any }).logbook;
const syllabusModel = (prisma as unknown as { syllabus: any }).syllabus;
const classModel = (prisma as unknown as { class: any }).class;

export type LogbookRecord = {
  id: string;
  teacherId: string;
  scheduleId: string | null;
  classId: string;
  sectionId: string | null;
  subjectId: string;
  sessionDate: Date;
  startTime: string;
  endTime: string;
  duration: number;
  unit: string;
  unitLabel: string;
  topic: string;
  topicLabel: string;
  methodology: string;
  methodologyOther: string | null;
  media: string;
  mediaOther: string | null;
  description: string | null;
  studentsPresent: number | null;
  studentsAbsent: number | null;
  roomNumber: string | null;
  status: string;
  isLateEntry: boolean;
  submittedAt: Date;
  attachments: string[];
  homeworkAssigned: string | null;
  remarks: string | null;
  createdAt: Date;
  updatedAt: Date;
  teacher: {
    id: string;
    fullname: string;
    email: string | null;
  } | null;
  subject: {
    id: string;
    name: string;
    code: string;
  } | null;
};

export type LogbookCreateInput = {
  teacherId: string;
  scheduleId: string | null;
  classId: string;
  sectionId: string | null;
  subjectId: string;
  sessionDate: Date;
  startTime: string;
  endTime: string;
  duration: number;
  unit: string;
  unitLabel: string;
  topic: string;
  topicLabel: string;
  methodology: string;
  methodologyOther: string | null;
  media: string;
  mediaOther: string | null;
  description: string | null;
  studentsPresent: number | null;
  studentsAbsent: number | null;
  roomNumber: string | null;
  status: string;
  isLateEntry: boolean;
  submittedAt: Date;
  attachments: string[];
  homeworkAssigned: string | null;
  remarks: string | null;
};

export type LogbookUpdateInput = Partial<LogbookCreateInput>;

export type LogbookAnalyticsRow = {
  teacherId: string;
  classId: string;
  sectionId: string | null;
  subjectId: string;
  sessionDate: Date;
  startTime: string;
  duration: number;
  methodology: string;
  media: string;
  status: string;
  isLateEntry: boolean;
  teacher: { fullname: string } | null;
  subject: { name: string } | null;
};

export type SyllabusCoverageRow = {
  classId: string;
  subjectId: string;
  units: Prisma.JsonValue;
  subject: { name: string } | null;
};

class LogbookRepository {
  async create(data: LogbookCreateInput) {
    return logbookModel.create({
      data,
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    }) as Promise<LogbookRecord>;
  }

  async findMany(where: Record<string, unknown>, take?: number) {
    return logbookModel.findMany({
      where,
      ...(take ? { take } : {}),
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: [{ sessionDate: "desc" }, { startTime: "desc" }],
    }) as Promise<LogbookRecord[]>;
  }

  async findById(id: string) {
    return logbookModel.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    }) as Promise<LogbookRecord | null>;
  }

  async updateById(id: string, data: LogbookUpdateInput) {
    return logbookModel.update({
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
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    }) as Promise<LogbookRecord>;
  }

  async deleteById(id: string) {
    return logbookModel.delete({
      where: { id },
    }) as Promise<LogbookRecord>;
  }

  async findForAnalytics(where: Record<string, unknown>) {
    return logbookModel.findMany({
      where,
      select: {
        teacherId: true,
        classId: true,
        sectionId: true,
        subjectId: true,
        sessionDate: true,
        startTime: true,
        duration: true,
        methodology: true,
        media: true,
        status: true,
        isLateEntry: true,
        teacher: { select: { fullname: true } },
        subject: { select: { name: true } },
      },
    }) as Promise<LogbookAnalyticsRow[]>;
  }

  async findClassNames(ids: string[]) {
    if (ids.length === 0) return new Map<string, string>();
    const rows: { id: string; name: string; grade: string }[] = await classModel.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, grade: true },
    });
    return new Map(rows.map((row) => [row.id, row.name || row.grade]));
  }

  async findActiveSyllabi(where: { classId?: string; subjectId?: string }) {
    return syllabusModel.findMany({
      where: { isActive: true, ...where },
      select: {
        classId: true,
        subjectId: true,
        units: true,
        subject: { select: { name: true } },
      },
    }) as Promise<SyllabusCoverageRow[]>;
  }

  async findActiveSyllabus(subjectId: string, classId: string) {
    return syllabusModel.findFirst({
      where: {
        subjectId,
        classId,
        isActive: true,
      },
      select: {
        id: true,
        units: true,
      },
    }) as Promise<{ id: string; units: Prisma.JsonValue } | null>;
  }

  async updateSyllabusUnits(syllabusId: string, units: Prisma.InputJsonValue) {
    return syllabusModel.update({
      where: { id: syllabusId },
      data: {
        units,
      },
    }) as Promise<{ id: string }>;
  }
}

export const logbookRepository = new LogbookRepository();
