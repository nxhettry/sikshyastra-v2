import { studentOrderSql } from "../../lib/student-order-sql";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

const classTestModel = (prisma as unknown as { classTest: any }).classTest;
const classTestResultModel = (prisma as unknown as { classTestResult: any }).classTestResult;

const includeGraph = {
  subject: { select: { id: true, name: true, code: true } },
  teacher: { select: { id: true, fullname: true } },
  results: true,
};

export type ClassTestRecord = {
  id: string;
  classId: string;
  sectionId: string | null;
  subjectId: string;
  teacherId: string;
  academicYear: string;
  title: string;
  testDate: Date;
  fullMarks: number;
  passMarks: number | null;
  status: string;
  weight: number | null;
  notes: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  subject: { id: string; name: string; code: string } | null;
  teacher: { id: string; fullname: string } | null;
  results: ClassTestResultRecord[];
};

export type ClassTestResultRecord = {
  id: string;
  classTestId: string;
  studentId: string;
  marksObtained: number | null;
  isAbsent: boolean;
  remarks: string | null;
};

class ClassTestRepository {
  async create(data: {
    classId: string;
    sectionId: string | null;
    subjectId: string;
    teacherId: string;
    academicYear: string;
    title: string;
    testDate: Date;
    fullMarks: number;
    passMarks: number | null;
    notes: string | null;
    createdBy: string;
    updatedBy: string;
  }): Promise<ClassTestRecord> {
    return classTestModel.create({ data, include: includeGraph });
  }

  async findById(id: string): Promise<ClassTestRecord | null> {
    return classTestModel.findUnique({ where: { id }, include: includeGraph });
  }

  async updateById(id: string, data: Record<string, unknown>): Promise<ClassTestRecord> {
    return classTestModel.update({ where: { id }, data, include: includeGraph });
  }

  async deleteById(id: string) {
    return classTestModel.delete({ where: { id } });
  }

  async findMany(where: Record<string, unknown>, limit: number, offset: number) {
    return classTestModel.findMany({
      where,
      include: includeGraph,
      orderBy: { testDate: "desc" },
      take: limit,
      skip: offset,
    }) as Promise<ClassTestRecord[]>;
  }

  async count(where: Record<string, unknown>) {
    return classTestModel.count({ where });
  }

  async upsertResult(
    classTestId: string,
    studentId: string,
    data: { marksObtained: number | null; isAbsent: boolean; remarks: string | null }
  ) {
    const schoolId = getCurrentSchoolId();
    return classTestResultModel.upsert({
      where: { classTestId_studentId: { classTestId, studentId } },
      create: { schoolId, classTestId, studentId, ...data },
      update: data,
    });
  }

  /**
   * Roster + any existing result for a class test, sourced directly from
   * StudentProfile (matching classId OR sectionId) — same rationale as
   * exam-symbol.repo.ts's roster query: most students predate
   * StudentEnrollment.
   */
  async findRosterWithResults(classTestId: string, classId: string, sectionId: string | null) {
    const rows = (await prisma.$queryRawUnsafe(
      `
        SELECT
          u."id" AS "studentUserId",
          u."fullname",
          sp."rollNumber",
          ctr."marksObtained",
          ctr."isAbsent",
          ctr."remarks"
        FROM "StudentProfile" sp
        JOIN "User" u ON u."id" = sp."userId"
        LEFT JOIN "ClassTestResult" ctr ON ctr."classTestId" = $3 AND ctr."studentId" = u."id"
        WHERE sp."schoolId" = $1
          AND (sp."classId" = $2 OR sp."sectionId" = $2)
          AND LOWER(COALESCE(sp."status", 'active')) NOT IN ('withdrawn', 'graduated', 'inactive')
        ORDER BY ${studentOrderSql("sp")}
      `,
      getCurrentSchoolId(),
      sectionId ?? classId,
      classTestId
    )) as Array<{
      studentUserId: string;
      fullname: string;
      rollNumber: string | null;
      marksObtained: number | null;
      isAbsent: boolean | null;
      remarks: string | null;
    }>;

    return rows;
  }

  async findResultsByStudent(studentId: string, filters: Record<string, unknown> = {}) {
    return classTestResultModel.findMany({
      where: { studentId, ...filters },
      include: { classTest: { include: includeGraph } },
      orderBy: { createdAt: "desc" },
    });
  }
}

export const classTestRepository = new ClassTestRepository();
