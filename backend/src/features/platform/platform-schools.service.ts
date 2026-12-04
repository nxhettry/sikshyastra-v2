import prisma from "../../lib/prisma";
import { CreateSchoolDto, HardDeleteSchoolDto, UpdateSchoolDto, UpdateSchoolFeaturesDto } from "./platform.dto";
import { provisionSchool, ServiceError } from "./provisioning";
import { generateDeviceSecret, hashDeviceSecret } from "../../lib/device-secret";
import { runWithSchool } from "../../lib/tenant-context";
import { schoolFeatureService } from "../school-feature/school-feature.service";
import { fiscalYearService } from "../fiscal-year/fiscal-year.service";
import { userService } from "../user/user.service";

export { ServiceError };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

class PlatformSchoolsService {
  async listSchools(includeArchived = false) {
    return prisma.school.findMany({
      where: includeArchived ? {} : { archivedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        slug: true,
        schoolName: true,
        isActive: true,
        isMaintenance: true,
        archivedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async createSchool(data: CreateSchoolDto) {
    const school = await provisionSchool(data);
    return {
      id: school.id,
      slug: school.slug,
      schoolName: school.schoolName,
      schoolNamePrefix: school.schoolNamePrefix,
      isActive: school.isActive,
      isMaintenance: school.isMaintenance,
    };
  }

  async getSchool(id: string) {
    const school = await prisma.school.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true, studentProfiles: true, classes: true },
        },
      },
    });
    if (!school) {
      throw createServiceError("School not found", 404);
    }

    const currentFiscalYear = await runWithSchool(id, () => fiscalYearService.getCurrentFiscalYear());

    return { ...school, currentFiscalYear };
  }

  async updateSchool(id: string, data: UpdateSchoolDto) {
    await this.assertSchoolExists(id);
    try {
      return await prisma.school.update({
        where: { id },
        data: {
          ...data,
          ...(data.schoolNamePrefix !== undefined && { schoolNamePrefix: data.schoolNamePrefix || null }),
        },
        select: {
          id: true,
          slug: true,
          schoolName: true,
          schoolNamePrefix: true,
          address: true,
          phone: true,
          email: true,
          pan: true,
          registrationNo: true,
          logoUrl: true,
          receiptPrefix: true,
          receiptFooter: true,
          isActive: true,
          isMaintenance: true,
        },
      });
    } catch (error: any) {
      if (error?.code === "P2002") {
        throw createServiceError("Another school already uses this code", 409);
      }
      throw error;
    }
  }

  async archiveSchool(id: string) {
    await this.assertSchoolExists(id);
    return prisma.school.update({
      where: { id },
      data: { archivedAt: new Date(), isActive: false },
      select: { id: true, archivedAt: true, isActive: true },
    });
  }

  async restoreSchool(id: string) {
    await this.assertSchoolExists(id);
    return prisma.school.update({
      where: { id },
      data: { archivedAt: null },
      select: { id: true, archivedAt: true, isActive: true },
    });
  }

  async hardDeleteSchool(id: string, data: HardDeleteSchoolDto) {
    const school = await prisma.school.findUnique({ where: { id }, select: { id: true, slug: true, archivedAt: true } });
    if (!school) {
      throw createServiceError("School not found", 404);
    }
    if (!school.archivedAt) {
      throw createServiceError("Archive the school before deleting it permanently", 409);
    }
    if (data.confirmSlug !== school.slug) {
      throw createServiceError("Confirmation text does not match the school's code", 400);
    }

    await prisma.school.delete({ where: { id } });
    return { id };
  }

  async listStaff(schoolId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () =>
      userService.getUsers({ type: "staff", search: "", status: "all", page: 1, limit: 200 }),
    );
  }

  async resetStaffPassword(schoolId: string, userId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => userService.resetPassword(userId, true));
  }

  // Returns the plaintext secret exactly once; only its hash is persisted.
  // Rotating invalidates whatever secret was previously configured on the
  // school's biometric device(s).
  async rotateAttendanceDeviceSecret(id: string) {
    const school = await prisma.school.findUnique({ where: { id }, select: { id: true } });
    if (!school) {
      const error: ServiceError = new Error("School not found");
      error.statusCode = 404;
      throw error;
    }

    const secret = generateDeviceSecret();
    const attendanceDeviceSecretHash = await hashDeviceSecret(secret);

    await prisma.school.update({
      where: { id },
      data: { attendanceDeviceSecretHash, attendanceDeviceSecretSetAt: new Date() },
    });

    return { deviceSecret: secret };
  }

  private async assertSchoolExists(id: string) {
    const school = await prisma.school.findUnique({ where: { id }, select: { id: true } });
    if (!school) {
      const error: ServiceError = new Error("School not found");
      error.statusCode = 404;
      throw error;
    }
  }

  async getFeatures(id: string) {
    await this.assertSchoolExists(id);
    return runWithSchool(id, () => schoolFeatureService.getFeatureStates(id));
  }

  async updateFeatures(id: string, data: UpdateSchoolFeaturesDto, updatedBy?: string) {
    await this.assertSchoolExists(id);
    return runWithSchool(id, () => schoolFeatureService.setFeatures(id, data.features, updatedBy));
  }
}

export const platformSchoolsService = new PlatformSchoolsService();
