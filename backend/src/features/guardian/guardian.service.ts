import { attachStudentClassNames } from "../../lib/student-class-names";
import { nepalDaysWindow } from "../../lib/nepal-time";
import { compareStudentOrder, profileStudentOrder } from "../../lib/student-order";
import { GuardianCreateInput, GuardianFilters, GuardianUpdateInput } from "./guardian.dto";
import { guardianProfileRepo, guardianPrisma, studentGuardianLinkRepo } from "./guardian.repo";
import { accountingService } from "../accounting/accounting.service";
import { courseProgressService } from "../syllabus/course-progress.service";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const normalizeOptionalString = (value?: string | null) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

class GuardianService {
  private async ensureUniqueContact(
    guardianId: string | null,
    phone?: string,
    email?: string | null
  ) {
    if (!phone && !email) {
      return;
    }

    const existing = await guardianProfileRepo.findFirst({
      where: {
        OR: [
          ...(phone ? [{ phone }] : []),
          ...(email ? [{ email }] : []),
        ],
        ...(guardianId ? { id: { not: guardianId } } : {}),
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      throw createServiceError("Guardian contact already exists", 409);
    }
  }

  private async mapLinkedCounts(guardianIds: string[]) {
    if (guardianIds.length === 0) {
      return new Map<string, number>();
    }

    const counts = await studentGuardianLinkRepo.groupBy({
      by: ["guardianId"],
      _count: {
        guardianId: true,
      },
      where: {
        guardianId: {
          in: guardianIds,
        },
      },
    });

    return new Map(
      counts.map((row: any) => [row.guardianId, row._count.guardianId])
    );
  }

  async listGuardians(filters: GuardianFilters) {
    const where: Record<string, unknown> = {};

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.search) {
      where.OR = [
        { fullName: { contains: filters.search, mode: "insensitive" } },
        { phone: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const guardians = await guardianProfileRepo.findMany({
      where,
      orderBy: {
        fullName: "asc",
      },
    });

    const countMap = await this.mapLinkedCounts(
      guardians.map((guardian: any) => guardian.id)
    );

    const items = guardians.map((guardian: any) => ({
      id: guardian.id,
      fullName: guardian.fullName,
      phone: guardian.phone,
      email: guardian.email,
      occupation: guardian.occupation,
      address: guardian.address,
      notes: guardian.notes,
      isActive: guardian.isActive,
      createdAt: guardian.createdAt,
      updatedAt: guardian.updatedAt,
      linkedStudentsCount: countMap.get(guardian.id) || 0,
    }));

    const summary = {
      total: items.length,
      active: items.filter((item: any) => item.isActive).length,
      inactive: items.filter((item: any) => !item.isActive).length,
    };

    return {
      items,
      summary,
      filters,
    };
  }

  async getGuardian(guardianId: string) {
    const guardian = await guardianProfileRepo.findUnique({
      where: { id: guardianId },
    });

    if (!guardian) {
      throw createServiceError("Guardian not found", 404);
    }

    const countMap = await this.mapLinkedCounts([guardian.id]);

    return {
      id: guardian.id,
      fullName: guardian.fullName,
      phone: guardian.phone,
      email: guardian.email,
      occupation: guardian.occupation,
      address: guardian.address,
      notes: guardian.notes,
      isActive: guardian.isActive,
      createdAt: guardian.createdAt,
      updatedAt: guardian.updatedAt,
      linkedStudentsCount: countMap.get(guardian.id) || 0,
    };
  }

  async createGuardian(data: GuardianCreateInput) {
    await this.ensureUniqueContact(null, data.phone, data.email || null);

    const created = await guardianProfileRepo.create({
      data: {
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        email: normalizeOptionalString(data.email) || null,
        occupation: normalizeOptionalString(data.occupation) || null,
        address: normalizeOptionalString(data.address) || null,
        notes: normalizeOptionalString(data.notes) || null,
        isActive: data.isActive ?? true,
      },
    });

    return {
      id: created.id,
      fullName: created.fullName,
      phone: created.phone,
      email: created.email,
      occupation: created.occupation,
      address: created.address,
      notes: created.notes,
      isActive: created.isActive,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
      linkedStudentsCount: 0,
    };
  }

  async updateGuardian(guardianId: string, data: GuardianUpdateInput) {
    const existing = await guardianProfileRepo.findUnique({
      where: { id: guardianId },
    });

    if (!existing) {
      throw createServiceError("Guardian not found", 404);
    }

    const nextPhone = data.phone ? data.phone.trim() : existing.phone;
    const nextEmail = normalizeOptionalString(data.email) ?? existing.email ?? null;

    await this.ensureUniqueContact(guardianId, nextPhone, nextEmail);

    const updated = await guardianProfileRepo.update({
      where: { id: guardianId },
      data: {
        fullName: data.fullName ? data.fullName.trim() : existing.fullName,
        phone: nextPhone,
        email: nextEmail,
        occupation: normalizeOptionalString(data.occupation) ?? existing.occupation,
        address: normalizeOptionalString(data.address) ?? existing.address,
        notes: normalizeOptionalString(data.notes) ?? existing.notes,
        isActive: data.isActive ?? existing.isActive,
      },
    });

    const countMap = await this.mapLinkedCounts([updated.id]);

    return {
      id: updated.id,
      fullName: updated.fullName,
      phone: updated.phone,
      email: updated.email,
      occupation: updated.occupation,
      address: updated.address,
      notes: updated.notes,
      isActive: updated.isActive,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      linkedStudentsCount: countMap.get(updated.id) || 0,
    };
  }

  async deleteGuardian(guardianId: string) {
    const guardian = await guardianProfileRepo.findUnique({
      where: { id: guardianId },
      select: { id: true },
    });

    if (!guardian) {
      throw createServiceError("Guardian not found", 404);
    }

    await guardianProfileRepo.delete({
      where: { id: guardianId },
    });

    return { id: guardianId };
  }

  async getLinkedStudentsForUser(userId: string) {
    const guardian = await guardianProfileRepo.findFirst({
      where: { linkedUserId: userId },
      select: { id: true },
    });

    if (!guardian) {
      throw createServiceError("Guardian profile not found for this user", 404);
    }

    const links = await studentGuardianLinkRepo.findMany({
      where: { guardianId: guardian.id },
      include: {
        student: {
          include: {
            user: {
              select: {
                id: true,
                fullname: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    await attachStudentClassNames(links.map((l: any)=>l.student));
    return links.sort((a: any,b: any) => compareStudentOrder(profileStudentOrder({ ...a.student.user, studentProfile: a.student }),profileStudentOrder({ ...b.student.user, studentProfile: b.student }))).map((link: any) => ({
      studentUserId: link.student.userId,
      studentProfileId: link.student.id,
      fullname: link.student.user.fullname,
      email: link.student.user.email,
      phone: link.student.user.phone,
      rollNumber: link.student.rollNumber,
      admissionNumber: link.student.admissionNumber,
      classId: link.student.classId,
      sectionId: link.student.sectionId,
      academicYear: link.student.academicYear,
      relationship: link.relationship,
      isPrimary: link.isPrimary,
    }));
  }

  async verifyGuardianStudentLink(guardianUserId: string, studentUserId: string) {
    const guardian = await guardianProfileRepo.findFirst({
      where: { linkedUserId: guardianUserId },
      select: { id: true },
    });
    if (!guardian) return false;

    const studentProfile = await guardianPrisma.studentProfile.findFirst({
      where: { userId: studentUserId },
      select: { id: true },
    });
    if (!studentProfile) return false;

    const link = await studentGuardianLinkRepo.findFirst({
      where: { guardianId: guardian.id, studentId: studentProfile.id },
    });
    return !!link;
  }

  async getChildDataForGuardian(
    guardianUserId: string,
    studentUserId: string,
    dataType: "attendance" | "account" | "results" | "homework" | "courses",
    query: Record<string, unknown>,
  ) {
    const isLinked = await this.verifyGuardianStudentLink(guardianUserId, studentUserId);
    if (!isLinked) {
      throw createServiceError("You do not have access to this student's data", 403);
    }

    const db = guardianPrisma;

    if (dataType === "attendance") {
      const timestamp = nepalDaysWindow(
        query.from ? String(query.from) : undefined,
        query.to ? String(query.to) : undefined,
      );
      if (!timestamp) {
        throw createServiceError("from/to must be dates in YYYY-MM-DD format, with from on or before to", 400);
      }
      const logs = await db.attendanceLog.findMany({
        where: { userId: studentUserId, timestamp },
        orderBy: { timestamp: "desc" },
      });
      return { logs };
    }

    if (dataType === "account") {
      const admissionId = typeof query.admissionId === "string" ? query.admissionId : undefined;
      return accountingService.getStudentAccount(studentUserId, admissionId);
    }

    if (dataType === "courses") {
      return courseProgressService.getStudentCourseProgress(studentUserId);
    }

    if (dataType === "results") {
      const studentProfile = await db.studentProfile.findFirst({
        where: { userId: studentUserId },
        select: { id: true },
      });
      if (!studentProfile) return { results: [] };
      const results = await db.examResult.findMany({
        where: {
          studentId: { in: [...new Set([studentProfile.id, studentUserId])] },
          publishedAt: { not: null },
        },
        include: { exam: { select: { title: true, startDate: true, endDate: true } } },
        orderBy: { createdAt: "desc" },
      });
      return { results };
    }

    if (dataType === "homework") {
      const studentProfile = await db.studentProfile.findFirst({
        where: { userId: studentUserId },
        select: { classId: true, sectionId: true },
      });
      if (!studentProfile?.classId) return { homeworks: [] };
      const homeworks = await db.homework.findMany({
        where: {
          classId: studentProfile.classId,
          ...(studentProfile.sectionId ? { sectionId: studentProfile.sectionId } : {}),
        },
        orderBy: [{ assignedDate: "desc" }, { createdAt: "desc" }],
      });
      return { homeworks };
    }

    throw createServiceError("Invalid data type", 400);
  }
}

export { createServiceError };
export const guardianService = new GuardianService();
