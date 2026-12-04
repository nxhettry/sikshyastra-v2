import {
  AcademicYearCreationDto,
  AcademicYearFiltersDto,
  AcademicYearStatus,
  AcademicYearUpdateDto,
  academicYearIdParamSchema,
} from "./academic-year.dto";
import { AcademicYearRecord, academicYearRepository } from "./academic-year.repo";
import { academicTermService } from "../academic-term/academic-term.service";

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

const toLegacyAcademicYear = (year: AcademicYearRecord) => {
  return {
    _id: year.id,
    id: year.id,
    title: year.title,
    englishStartDate: year.englishStartDate,
    englishEndDate: year.englishEndDate,
    nepaliStartDate: year.nepaliStartDate,
    nepaliEndDate: year.nepaliEndDate,
    status: year.status,
    isDefault: year.isDefault,
    description: year.description || "",
    feeRules: year.feeRules,
    admissionStartDate: year.admissionStartDate,
    admissionEndDate: year.admissionEndDate,
    admissionNepaliStartDate: year.admissionNepaliStartDate,
    admissionNepaliEndDate: year.admissionNepaliEndDate,
    createdBy: year.createdBy,
    updatedBy: year.updatedBy,
    createdAt: year.createdAt,
    updatedAt: year.updatedAt,
  };
};

class AcademicYearService {
  private deriveStatus(startDate: Date, endDate: Date): AcademicYearStatus {
    const now = new Date();

    if (now < startDate) return "upcoming";
    if (now > endDate) return "completed";
    return "active";
  }

  async createAcademicYear(data: AcademicYearCreationDto, createdById: string) {
    const existingAcademicYear = await academicYearRepository.findByTitle(data.title);

    if (existingAcademicYear) {
      throw createServiceError("Academic year with this title already exists", 409);
    }

    if (data.isDefault) {
      const existingDefault = await academicYearRepository.findDefaultYear();
      if (existingDefault) {
        throw createServiceError(
          "Another academic year is already set as default. Please unset it first.",
          409
        );
      }
    }

    const englishStartDate = new Date(data.englishStartDate);
    const englishEndDate = new Date(data.englishEndDate);

    const overlappingAcademicYear = await academicYearRepository.findOverlappingByDates(
      englishStartDate,
      englishEndDate
    );

    if (overlappingAcademicYear) {
      throw createServiceError(
        `Date range overlaps with existing academic year "${overlappingAcademicYear.title}". Please choose non-overlapping start and end dates.`,
        409
      );
    }

    try {
      const created = await academicYearRepository.create({
        title: data.title,
        englishStartDate,
        englishEndDate,
        nepaliStartDate: data.nepaliStartDate,
        nepaliEndDate: data.nepaliEndDate,
        status: this.deriveStatus(englishStartDate, englishEndDate),
        description: data.description || "",
        isDefault: data.isDefault || false,
        admissionStartDate: data.admissionStartDate
          ? new Date(data.admissionStartDate)
          : undefined,
        admissionEndDate: data.admissionEndDate ? new Date(data.admissionEndDate) : undefined,
        admissionNepaliStartDate: data.admissionNepaliStartDate,
        admissionNepaliEndDate: data.admissionNepaliEndDate,
        createdBy: createdById,
      });

      // Every academic year must have at least one term, so no downstream
      // caller ever has to handle a year with none — that case is what would
      // force StudentEnrollment.termId to be nullable and bring back the
      // free-text label this replaced. An annual year gets a single "Full
      // Year"; a semester or trimester year gets its periods split evenly
      // across the same span.
      await academicTermService.ensureTermsForYear(
        created.id,
        { startDate: englishStartDate, endDate: englishEndDate },
        data.termType ?? "FULL_YEAR",
        createdById,
      );

      return toLegacyAcademicYear(created);
    } catch (error: any) {
      // The findDefaultYear() check above is TOCTOU-racy under concurrent
      // requests; the partial unique index on (schoolId) WHERE isDefault is
      // the actual backstop and raises P2002 here if two requests race.
      if (error?.code === "P2002" && data.isDefault) {
        throw createServiceError(
          "Another academic year is already set as default. Please unset it first.",
          409
        );
      }
      throw error;
    }
  }

  async updateAcademicYearStatuses() {
    await academicYearRepository.updateStatuses(new Date());
  }

  async updateAcademicYear(id: string, data: AcademicYearUpdateDto, updaterId: string) {
    const parsed = academicYearIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid academic year ID format", 400);

    const existing = await academicYearRepository.findById(id);
    if (!existing) throw createServiceError("Academic year not found", 404);

    if (data.title && data.title !== existing.title) {
      const dup = await academicYearRepository.findByTitle(data.title);
      if (dup) throw createServiceError("Academic year with this title already exists", 409);
    }

    if (data.isDefault) {
      const def = await academicYearRepository.findDefaultYear();
      if (def && def.id !== id) throw createServiceError("Another academic year is already set as default. Please unset it first.", 409);
    }

    const nextStart = data.englishStartDate ? new Date(data.englishStartDate) : existing.englishStartDate;
    const nextEnd = data.englishEndDate ? new Date(data.englishEndDate) : existing.englishEndDate;

    if (nextStart >= nextEnd) throw createServiceError("End date must be after start date", 409);

    const overlapping = await academicYearRepository.findOverlappingByDates(nextStart, nextEnd, id);
    if (overlapping) throw createServiceError(`Date range overlaps with existing academic year "${overlapping.title}".`, 409);

    const status = data.status || this.deriveStatus(nextStart, nextEnd);

    const updated = await academicYearRepository.updateById(id, {
      ...(data.title ? { title: data.title } : {}),
      ...(data.englishStartDate ? { englishStartDate: nextStart } : {}),
      ...(data.englishEndDate ? { englishEndDate: nextEnd } : {}),
      ...(data.nepaliStartDate ? { nepaliStartDate: data.nepaliStartDate } : {}),
      ...(data.nepaliEndDate ? { nepaliEndDate: data.nepaliEndDate } : {}),
      ...(data.description !== undefined ? { description: data.description || "" } : {}),
      ...(data.admissionStartDate !== undefined ? { admissionStartDate: data.admissionStartDate ? new Date(data.admissionStartDate) : null } : {}),
      ...(data.admissionEndDate !== undefined ? { admissionEndDate: data.admissionEndDate ? new Date(data.admissionEndDate) : null } : {}),
      ...(data.admissionNepaliStartDate !== undefined ? { admissionNepaliStartDate: data.admissionNepaliStartDate } : {}),
      ...(data.admissionNepaliEndDate !== undefined ? { admissionNepaliEndDate: data.admissionNepaliEndDate } : {}),
      ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
      ...(data.status ? { status } : { status }),
      updatedBy: updaterId,
    } as any);

    return toLegacyAcademicYear(updated);
  }

  async deleteAcademicYear(id: string) {
    const parsed = academicYearIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid academic year ID format", 400);

    const existing = await academicYearRepository.findById(id);
    if (!existing) throw createServiceError("Academic year not found", 404);

    if (existing.isDefault) throw createServiceError("Cannot delete the default academic year. Unset default first.", 409);

    const batchCount = await academicYearRepository.countBatchesByAcademicYearId(id);
    if (batchCount > 0) throw createServiceError("Cannot delete academic year with existing batches. Delete batches first.", 409);

    await academicYearRepository.deleteById(id);
    return { message: "Academic year deleted successfully" };
  }

  async getAcademicYears(filters: AcademicYearFiltersDto) {
    await this.updateAcademicYearStatuses();

    const where: Record<string, unknown> = {};

    if (filters.status && filters.status !== "all") {
      where.status = filters.status;
    }

    if (typeof filters.isDefault === "boolean") {
      where.isDefault = filters.isDefault;
    }

    if (filters.search) {
      where.OR = [
        {
          title: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (filters.admissionOpen) {
      const now = new Date();
      where.admissionStartDate = {
        lte: now,
      };
      where.admissionEndDate = {
        gte: now,
      };
    }

    const years = await academicYearRepository.findMany(where);
    return years.map(toLegacyAcademicYear);
  }
}

export { createServiceError };
export const academicYearService = new AcademicYearService();
