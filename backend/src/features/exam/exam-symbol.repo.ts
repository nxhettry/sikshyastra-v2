import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";

const examSymbolSchemeModel = (prisma as unknown as { examSymbolScheme: any }).examSymbolScheme;
const symbolNumberModel = (prisma as unknown as { symbolNumber: any }).symbolNumber;

export type RosterRow = {
  studentUserId: string;
  fullname: string;
  rollNumber: string | null;
  profileId: string;
  admissionDate: Date | string | null;
};

export type SymbolNumberRecord = {
  id: string;
  examId: string;
  studentId: string;
  classSectionId: string;
  symbolNo: string;
  sequence: number;
  examType: string;
  academicYear: string;
  issuedAt: Date;
  issuedBy: string | null;
};

class ExamSymbolRepository {
  async findScheme(examType: string) {
    return examSymbolSchemeModel.findUnique({
      where: { schoolId_examType: { schoolId: getCurrentSchoolId(), examType } },
    });
  }

  async upsertScheme(examType: string, code: string, template: string) {
    const schoolId = getCurrentSchoolId();
    return examSymbolSchemeModel.upsert({
      where: { schoolId_examType: { schoolId, examType } },
      create: { schoolId, examType, code, template },
      update: { code, template },
    });
  }

  async findClassLabel(classId: string) {
    return prisma.class.findUnique({
      where: { id: classId },
      select: { name: true, grade: true },
    });
  }

  /**
   * A class-section's roster, sourced directly from StudentProfile — the
   * same source most of the exam module already reads from (result entry,
   * marks entry), rather than the newer StudentEnrollment table, which
   * most existing students predate (see docs/academic-structure-
   * enrollment-TODO.md). classSectionId may land in either classId or
   * sectionId depending on whether that Class row is a standalone class
   * or a section under one — matches ExamResultManagementView's own
   * classId/sectionId duality.
   */
  async findRosterForClassSection(classSectionId: string): Promise<RosterRow[]> {
    const rows = (await prisma.$queryRawUnsafe(
      `
        SELECT
          u."id" AS "studentUserId",
          u."fullname",
          sp."id" AS "profileId",
          sp."rollNumber",
          sp."admissionDate" AS "admissionDate"
        FROM "StudentProfile" sp
        JOIN "User" u ON u."id" = sp."userId"
        WHERE sp."schoolId" = $1
          AND (sp."classId" = $2 OR sp."sectionId" = $2)
          AND LOWER(COALESCE(sp."status", 'active')) NOT IN ('withdrawn', 'graduated', 'inactive')
        ORDER BY
          CASE WHEN sp."rollNumber" ~ '^\\d+$' THEN CAST(sp."rollNumber" AS INTEGER) ELSE NULL END ASC NULLS LAST,
          u."fullname" ASC
      `,
      getCurrentSchoolId(),
      classSectionId
    )) as RosterRow[];

    return rows;
  }

  async findExistingByExam(examId: string): Promise<SymbolNumberRecord[]> {
    return symbolNumberModel.findMany({ where: { examId } });
  }

  async findByExamAndStudent(examId: string, studentId: string): Promise<SymbolNumberRecord | null> {
    return symbolNumberModel.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
  }

  async create(data: {
    examId: string;
    studentId: string;
    classSectionId: string;
    symbolNo: string;
    sequence: number;
    examType: string;
    academicYear: string;
    issuedBy?: string;
  }): Promise<SymbolNumberRecord> {
    return symbolNumberModel.create({ data });
  }

  async findByExam(examId: string, classSectionId?: string): Promise<SymbolNumberRecord[]> {
    return symbolNumberModel.findMany({
      where: { examId, ...(classSectionId ? { classSectionId } : {}) },
    });
  }
}

export const examSymbolRepository = new ExamSymbolRepository();
