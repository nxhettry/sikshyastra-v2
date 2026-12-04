import prisma from "../../lib/prisma";
import { runWithSchool } from "../../lib/tenant-context";
import { FiscalYearCreationDto, FiscalYearUpdateDto } from "../fiscal-year/fiscal-year.dto";
import { fiscalYearService } from "../fiscal-year/fiscal-year.service";
import { previewCarryForward, applyCarryForward } from "../accounting/fiscal-year-carry-forward.service";
import { ServiceError } from "./platform-schools.service";

export { ServiceError };

// Thin per-school passthrough so a platform admin can manage a specific
// school's fiscal calendar, same shape as platformSchoolsService.getFeatures
// / updateFeatures: every call runs inside runWithSchool(schoolId, ...) so
// the tenant-scoping Prisma extension can resolve getCurrentSchoolId().
// Fiscal years are managed only from here — a school never edits its own.
class PlatformFiscalYearService {
  private async assertSchoolExists(schoolId: string) {
    const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      const error: ServiceError = new Error("School not found");
      error.statusCode = 404;
      throw error;
    }
  }

  async list(schoolId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => fiscalYearService.getFiscalYears());
  }

  async create(schoolId: string, data: FiscalYearCreationDto, createdBy: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => fiscalYearService.createFiscalYear(data, createdBy));
  }

  async update(schoolId: string, fiscalYearId: string, data: FiscalYearUpdateDto, updatedBy: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => fiscalYearService.updateFiscalYear(fiscalYearId, data, updatedBy));
  }

  async setCurrent(schoolId: string, fiscalYearId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => fiscalYearService.setCurrent(fiscalYearId));
  }

  async close(schoolId: string, fiscalYearId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => fiscalYearService.close(fiscalYearId));
  }

  async previewCarryForward(schoolId: string, fiscalYearId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => previewCarryForward(fiscalYearId));
  }

  async applyCarryForward(schoolId: string, fiscalYearId: string, actorId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => applyCarryForward(fiscalYearId, actorId));
  }
}

export const platformFiscalYearService = new PlatformFiscalYearService();
