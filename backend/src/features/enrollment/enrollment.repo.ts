import prisma from "../../lib/prisma";

const enrollmentModel = (prisma as unknown as { studentEnrollment: any }).studentEnrollment;
const studentProfileModel = (prisma as unknown as { studentProfile: any }).studentProfile;
const classModel = (prisma as unknown as { class: any }).class;
const batchModel = (prisma as unknown as { batch: any }).batch;
const userModel = (prisma as unknown as { user: any }).user;

export type EnrollmentStatus = "CURRENT" | "PROMOTED" | "REPEATED" | "GRADUATED" | "LEFT" | "TRANSFERRED";
export type JoinType = "FRESH" | "LATERAL" | "TRANSFER" | "READMISSION";

export type EnrollmentRecord = {
  id: string;
  schoolId: string;
  studentUserId: string;
  batchId: string;
  classId: string;
  sectionId: string | null;
  academicYearId: string;
  termId: string;
  placementId: string;
  status: EnrollmentStatus;
  joinType: JoinType;
  exitReason: string | null;
  rollNumber: string | null;
  startedAt: Date;
  endedAt: Date | null;
  promotedFromId: string | null;
  promotionBatchId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type EnrollmentCreateInput = {
  studentUserId: string;
  batchId: string;
  classId: string;
  sectionId: string | null;
  academicYearId: string;
  termId: string;
  placementId: string;
  rollNumber: string | null;
  status: EnrollmentStatus;
  joinType?: JoinType;
  exitReason?: string | null;
  promotedFromId: string | null;
  promotionBatchId: string | null;
  createdBy: string;
};

class EnrollmentRepository {
  async findCurrentByStudent(studentUserId: string) {
    return enrollmentModel.findFirst({
      where: { studentUserId, status: "CURRENT" },
    }) as Promise<EnrollmentRecord | null>;
  }

  async findHistoryByStudent(studentUserId: string) {
    return enrollmentModel.findMany({
      where: { studentUserId },
      orderBy: { startedAt: "desc" },
    }) as Promise<EnrollmentRecord[]>;
  }

  async findCurrentByClass(classId: string, sectionId?: string) {
    return enrollmentModel.findMany({
      where: { classId, status: "CURRENT", ...(sectionId ? { sectionId } : {}) },
      orderBy: { rollNumber: "asc" },
    }) as Promise<EnrollmentRecord[]>;
  }

  /** Every enrollment for a class in a specific term — the year-scoped roster, including rows already closed by a later promotion, which is what viewing a past year needs. */
  async findByClassAndTerm(classId: string, termId: string, sectionId?: string) {
    return enrollmentModel.findMany({
      where: { classId, termId, ...(sectionId ? { sectionId } : {}) },
      orderBy: { rollNumber: "asc" },
    }) as Promise<EnrollmentRecord[]>;
  }

  async findByStudentAndTerm(studentUserId: string, termId: string) {
    return enrollmentModel.findFirst({
      where: { studentUserId, termId },
    }) as Promise<EnrollmentRecord | null>;
  }

  async countCurrentByClass(classId: string) {
    return enrollmentModel.count({ where: { classId, status: "CURRENT" } }) as Promise<number>;
  }

  /** Head count per placement cell in one pass, so a term grid isn't N+1. */
  async countCurrentByPlacementIds(placementIds: string[]): Promise<Map<string, number>> {
    if (placementIds.length === 0) return new Map();
    const rows = await enrollmentModel.groupBy({
      by: ["placementId"],
      where: { placementId: { in: placementIds }, status: "CURRENT" },
      _count: { _all: true },
    });
    return new Map(rows.map((row: any) => [row.placementId as string, row._count._all as number]));
  }

  async findUsersByIds(userIds: string[]) {
    if (userIds.length === 0) return [];
    return userModel.findMany({
      where: { id: { in: userIds } },
      select: { id: true, fullname: true, email: true, phone: true },
    }) as Promise<Array<{ id: string; fullname: string; email: string | null; phone: string }>>;
  }

  async findClassesByIds(classIds: string[]) {
    if (classIds.length === 0) return [];
    return classModel.findMany({
      where: { id: { in: classIds } },
      select: { id: true, name: true, levelNumber: true },
    }) as Promise<Array<{ id: string; name: string; levelNumber: number | null }>>;
  }

  async findClassById(classId: string) {
    return classModel.findUnique({
      where: { id: classId },
      select: { id: true, courseId: true, isActive: true, name: true },
    });
  }

  async findBatchById(batchId: string) {
    return batchModel.findUnique({
      where: { id: batchId },
      select: { id: true, courseId: true, isActive: true, name: true },
    });
  }

  async findBatchesByIds(batchIds: string[]) {
    if (batchIds.length === 0) return [];
    return batchModel.findMany({
      where: { id: { in: batchIds } },
      select: { id: true, name: true },
    }) as Promise<Array<{ id: string; name: string }>>;
  }

  async findStudentProfileByUserId(userId: string) {
    return studentProfileModel.findUnique({ where: { userId } });
  }

  // Creates the new enrollment row and, in the same transaction, closes the
  // student's previous CURRENT row (if any) and refreshes the
  // StudentProfile.classId/sectionId/batchId cache — the three things that
  // must always move together, or the cache and the source of truth drift.
  async createAndActivate(
    data: EnrollmentCreateInput,
    options: { closePreviousStatus?: EnrollmentStatus } = {},
  ): Promise<EnrollmentRecord> {
    return prisma.$transaction(async (tx) => {
      const txEnrollment = (tx as unknown as { studentEnrollment: any }).studentEnrollment;
      const txStudentProfile = (tx as unknown as { studentProfile: any }).studentProfile;

      if (options.closePreviousStatus) {
        await txEnrollment.updateMany({
          where: { studentUserId: data.studentUserId, status: "CURRENT" },
          data: { status: options.closePreviousStatus, endedAt: new Date() },
        });
      }

      const created = (await txEnrollment.create({ data })) as EnrollmentRecord;

      await txStudentProfile.updateMany({
        where: { userId: data.studentUserId },
        data: {
          classId: data.classId,
          sectionId: data.sectionId,
          batchId: data.batchId,
          rollNumber: data.rollNumber,
        },
      });

      return created;
    });
  }

  // Ends a student's CURRENT enrollment without opening a replacement —
  // used for withdrawal, where there is no next class to move into.
  async closeCurrent(studentUserId: string, status: EnrollmentStatus): Promise<{ count: number }> {
    return enrollmentModel.updateMany({
      where: { studentUserId, status: "CURRENT" },
      data: { status, endedAt: new Date() },
    });
  }
}

export const enrollmentRepository = new EnrollmentRepository();
