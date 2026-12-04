import { Prisma } from "@prisma/client";
import { CreateBatchDto, ListBatchQueryDto, UpdateBatchDto, batchIdParamSchema } from "./batch.dto";
import { BatchRecord, batchRepository } from "./batch.repo";

export interface BatchFilters {
  academicYearId?: string;
  courseId?: string;
  search?: string;
  isActive?: boolean;
}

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

const toLegacyBatch = (batch: BatchRecord) => {
  return {
    _id: batch.id,
    id: batch.id,
    name: batch.name,
    courseId: batch.courseId,
    academicYearId: batch.academicYearId,
    academicYear: batch.academicYear,
    description: batch.description || "",
    isActive: batch.isActive,
    createdBy: batch.createdBy,
    updatedBy: batch.updatedBy,
    createdAt: batch.createdAt,
    updatedAt: batch.updatedAt,
  };
};

class BatchService {
  async createBatch(input: CreateBatchDto, currentUserId: string) {
    const [academicYear, course] = await Promise.all([
      batchRepository.findAcademicYearById(input.academicYearId),
      batchRepository.findCourseById(input.courseId),
    ]);

    if (!academicYear) {
      throw createServiceError("Academic year not found", 404);
    }
    if (!course) {
      throw createServiceError("Course not found", 404);
    }
    if (!course.isActive) {
      throw createServiceError("Cannot create a batch for an inactive course", 409);
    }

    const existing = await batchRepository.findExistingByNameAndAcademicYearId(
      input.name.trim(),
      input.academicYearId
    );

    if (existing) {
      throw createServiceError(
        "A batch with this name already exists for the selected academic year",
        409
      );
    }

    const created = await batchRepository.create({
      name: input.name.trim(),
      courseId: input.courseId,
      academicYearId: input.academicYearId,
      academicYear: input.academicYear?.trim() || academicYear.title,
      description: input.description?.trim() || "",
      isActive: input.isActive ?? true,
      createdBy: currentUserId,
      updatedBy: currentUserId,
    });

    return toLegacyBatch(created);
  }

  async getBatches(filters: BatchFilters = {}) {
    const where: Prisma.BatchWhereInput = {};

    if (filters.academicYearId) {
      where.academicYearId = filters.academicYearId;
    }

    if (filters.courseId) {
      where.courseId = filters.courseId;
    }

    if (typeof filters.isActive === "boolean") {
      where.isActive = filters.isActive;
    }

    if (filters.search?.trim()) {
      where.OR = [
        {
          name: {
            contains: filters.search.trim(),
            mode: "insensitive",
          },
        },
        {
          academicYear: {
            contains: filters.search.trim(),
            mode: "insensitive",
          },
        },
      ];
    }

    const batches = await batchRepository.findMany(where as unknown as Record<string, unknown>);

    return {
      batches: batches.map(toLegacyBatch),
      total: batches.length,
    };
  }

  async updateBatch(id: string, input: UpdateBatchDto, currentUserId: string) {
    const parsed = batchIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid batch ID format", 400);

    const existing = await batchRepository.findById(id);
    if (!existing) throw createServiceError("Batch not found", 404);

    const nextName = input.name?.trim() ?? existing.name;
    const nextAcademicYearId = input.academicYearId ?? existing.academicYearId;

    if (input.academicYearId && input.academicYearId !== existing.academicYearId) {
      const ay = await batchRepository.findAcademicYearById(input.academicYearId);
      if (!ay) throw createServiceError("Academic year not found", 404);
    }

    if (input.courseId && input.courseId !== existing.courseId) {
      const course = await batchRepository.findCourseById(input.courseId);
      if (!course) throw createServiceError("Course not found", 404);
      if (!course.isActive) throw createServiceError("Cannot move a batch to an inactive course", 409);
    }

    const dup = await batchRepository.findExistingByNameAndAcademicYearIdExcludeId(
      nextName,
      nextAcademicYearId,
      id
    );
    if (dup) throw createServiceError("A batch with this name already exists for the selected academic year", 409);

    let academicYearTitle: string | undefined;
    if (input.academicYearId) {
      const ay = await batchRepository.findAcademicYearById(input.academicYearId);
      academicYearTitle = ay?.title;
    }

    const updated = await batchRepository.updateById(id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.courseId ? { courseId: input.courseId } : {}),
      ...(input.academicYearId ? { academicYearId: input.academicYearId } : {}),
      ...(academicYearTitle ? { academicYear: academicYearTitle } : input.academicYear ? { academicYear: input.academicYear.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || "" } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      updatedBy: currentUserId,
    } as any);

    return toLegacyBatch(updated);
  }

  async deleteBatch(id: string) {
    const parsed = batchIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid batch ID format", 400);

    const existing = await batchRepository.findById(id);
    if (!existing) throw createServiceError("Batch not found", 404);

    const [classCount, enrollmentCount] = await Promise.all([
      batchRepository.countClassesByBatchId(id),
      batchRepository.countEnrollmentsByBatchId(id),
    ]);
    if (classCount > 0) {
      throw createServiceError("Cannot delete batch with existing classes. Move or archive them first.", 409);
    }
    if (enrollmentCount > 0) {
      throw createServiceError("Cannot delete a batch with enrolled students.", 409);
    }

    await batchRepository.softDeleteById(id);
    return { message: "Batch deleted successfully" };
  }

  normalizeFilters(query: ListBatchQueryDto): BatchFilters {
    return {
      academicYearId: query.academicYearId,
      courseId: query.courseId,
      search: query.search,
      isActive: query.isActive,
    };
  }
}

export { createServiceError };
export const batchService = new BatchService();
