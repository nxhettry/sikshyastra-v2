import prisma from "../../lib/prisma";
import { InstantWindow } from "../../lib/nepal-time";

const db = prisma as unknown as {
  department: any;
  exam: any;
  examResult: any;
  user: any;
  routinePeriod: any;
  loginEvent: any;
};

export type ExamOption = {
  id: string;
  title: string;
  academicYear: string;
  examType: string;
  startDate: Date;
  retakeRound: number;
  resultsPublishedAt: Date | null;
};

export type ExamResultRow = {
  studentId: string;
  classSectionId: string;
  subjectId: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  gradePoint: number | null;
  grade: string | null;
  passStatus: string | null;
  isAbsent: boolean;
};

export type SchedulePeriodRow = {
  dayOfWeek: string;
  teacherId: string | null;
  subjectId: string | null;
  teacher: { fullname: string } | null;
  subject: { name: string } | null;
  slot: { startTime: string; endTime: string };
  routine: { classId: string; sectionId: string | null };
};

export type LoginEventRow = { userId: string; role: string; device: string; createdAt: Date };

export type AccountRow = { id: string; fullname: string; role: string };

const examOptionSelect = {
  id: true,
  title: true,
  academicYear: true,
  examType: true,
  startDate: true,
  retakeRound: true,
  resultsPublishedAt: true,
};

class ReportsRepository {
  async findDepartmentNames(): Promise<Map<string, string>> {
    const rows: { id: string; name: string }[] = await db.department.findMany({
      select: { id: true, name: true },
    });
    return new Map(rows.map((row) => [row.id, row.name]));
  }

  async findUserNames(ids: string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows: { id: string; fullname: string }[] = await db.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, fullname: true },
    });
    return new Map(rows.map((row) => [row.id, row.fullname]));
  }

  async findExamsWithResults(limit = 60): Promise<ExamOption[]> {
    return db.exam.findMany({
      where: { results: { some: {} } },
      select: examOptionSelect,
      orderBy: { startDate: "desc" },
      take: limit,
    });
  }

  async findExam(id: string): Promise<ExamOption | null> {
    return db.exam.findUnique({ where: { id }, select: examOptionSelect });
  }

  async findExamResults(examId: string): Promise<ExamResultRow[]> {
    return db.examResult.findMany({
      where: { examId },
      select: {
        studentId: true,
        classSectionId: true,
        subjectId: true,
        marksObtained: true,
        fullMarks: true,
        passMarks: true,
        gradePoint: true,
        grade: true,
        passStatus: true,
        isAbsent: true,
      },
    });
  }

  /** Non-break periods of every routine in force on `day` (date-only, UTC midnight). */
  async findRoutinePeriodsInForce(day: Date): Promise<SchedulePeriodRow[]> {
    return db.routinePeriod.findMany({
      where: {
        slot: { isBreak: false },
        routine: {
          isActive: true,
          effectiveFrom: { lte: day },
          OR: [{ effectiveUntil: null }, { effectiveUntil: { gte: day } }],
        },
      },
      select: {
        dayOfWeek: true,
        teacherId: true,
        subjectId: true,
        teacher: { select: { fullname: true } },
        subject: { select: { name: true } },
        slot: { select: { startTime: true, endTime: true } },
        routine: { select: { classId: true, sectionId: true } },
      },
    });
  }

  async findActiveTeachers(): Promise<AccountRow[]> {
    return db.user.findMany({
      where: { isActive: true, role: { equals: "teacher", mode: "insensitive" } },
      select: { id: true, fullname: true, role: true },
      orderBy: { fullname: "asc" },
    });
  }

  /** Active users who can sign in (have credentials). */
  async findLoginAccounts(role?: string): Promise<AccountRow[]> {
    return db.user.findMany({
      where: {
        isActive: true,
        username: { not: null },
        ...(role ? { role: { equals: role, mode: "insensitive" } } : {}),
      },
      select: { id: true, fullname: true, role: true },
    });
  }

  async findLoginEvents(window: InstantWindow, role?: string): Promise<LoginEventRow[]> {
    return db.loginEvent.findMany({
      where: { createdAt: window, ...(role ? { role } : {}) },
      select: { userId: true, role: true, device: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
  }

  /** Most recent login per user, across all time. */
  async findLastLogins(userIds: string[]): Promise<Map<string, Date>> {
    if (userIds.length === 0) return new Map();
    const rows: { userId: string; createdAt: Date }[] = await db.loginEvent.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      distinct: ["userId"],
    });
    return new Map(rows.map((row) => [row.userId, row.createdAt]));
  }

  async findFirstLoginAt(): Promise<Date | null> {
    const first: { createdAt: Date } | null = await db.loginEvent.findFirst({
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return first?.createdAt ?? null;
  }
}

export const reportsRepository = new ReportsRepository();
