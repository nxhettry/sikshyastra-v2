import { Prisma } from "@prisma/client";
import { SubjectDto, SubjectQueryDto, UpdateSubjectDto } from "./subject.dto";
import { subjectRepository } from "./subject.repo";

export interface SubjectFilters {
  category?: string;
  search?: string;
  grade?: string;
  classId?: string;
  isCompulsory?: boolean;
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

const toLegacySubject = (subject: {
  id: string;
  name: string;
  code: string;
  classId: string;
  category: string;
  description: string | null;
  credits: number | null;
  isCompulsory: boolean;
  grades: string[];
  totalHours: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}) => {
  return {
    _id: subject.id,
    id: subject.id,
    name: subject.name,
    code: subject.code,
    classId: subject.classId,
    category: subject.category,
    description: subject.description || "",
    credits: subject.credits ?? 0,
    isCompulsory: subject.isCompulsory,
    grades: subject.grades,
    totalHours: subject.totalHours ?? 0,
    isActive: subject.isActive,
    createdAt: subject.createdAt,
    updatedAt: subject.updatedAt,
  };
};

class SubjectService {
  private async generateSubjectCode(name: string, classId: string): Promise<string> {
    const words = name.trim().split(/\s+/);
    let baseCode = "";

    if (words.length > 1) {
      baseCode = words
        .map((word) => word[0])
        .join("")
        .toUpperCase()
        .slice(0, 4);
    } else {
      baseCode = name.slice(0, 4).toUpperCase();
    }

    if (baseCode.length < 2) {
      baseCode = (name.slice(0, 4) + "SUB").slice(0, 4).toUpperCase();
    }

    let code = baseCode;
    let counter = 1;

    while (await subjectRepository.findCodeInClass(code, classId)) {
      counter += 1;
      code = `${baseCode}${counter}`;
    }

    return code;
  }

  async createSubject(data: SubjectDto) {
    if (!data.classId) {
      throw createServiceError("Class ID is required", 400);
    }

    const normalizedCode =
      !data.code || data.code.trim() === ""
        ? await this.generateSubjectCode(data.name, data.classId)
        : data.code.toUpperCase().trim();

    const existingCode = await subjectRepository.findCodeInClass(normalizedCode, data.classId);
    if (existingCode) {
      throw createServiceError("Subject with this code already exists for this class", 409);
    }

    const existingName = await subjectRepository.findNameInClass(data.name.trim(), data.classId);
    if (existingName) {
      throw createServiceError("Subject with this name already exists for this class", 409);
    }

    const created = await subjectRepository.create({
      ...data,
      code: normalizedCode,
    });

    return toLegacySubject(created);
  }

  async createSubjectsBulk(classId: string, items: Omit<SubjectDto, "classId">[]) {
    const created: ReturnType<typeof toLegacySubject>[] = [];
    const failed: { name: string; error: string }[] = [];

    // Sequential so per-class code generation and duplicate checks stay
    // consistent; one bad row is reported, not allowed to abort the batch.
    for (const item of items) {
      try {
        created.push(await this.createSubject({ ...item, classId }));
      } catch (error) {
        const serviceError = error as ServiceError;
        failed.push({
          name: item.name,
          error: serviceError.message || "Failed to create subject",
        });
      }
    }

    return {
      created,
      failed,
      createdCount: created.length,
      failedCount: failed.length,
    };
  }

  async getSubjects(filters: SubjectFilters) {
    const { category, search, classId, isCompulsory, isActive } = filters;

    const where: Prisma.SubjectWhereInput = {};

    if (classId) {
      where.classId = classId;
    }

    if (category && category !== "all") {
      where.category = category;
    }

    if (filters.grade && filters.grade !== "all") {
      where.grades = {
        has: filters.grade,
      };
    }

    if (isCompulsory !== undefined) {
      where.isCompulsory = isCompulsory;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    } else {
      where.isActive = true;
    }

    if (search && search.trim() !== "") {
      where.OR = [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          code: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    const subjects = await subjectRepository.findMany(where);

    return {
      subjects: subjects.map(toLegacySubject),
      total: subjects.length,
      filters: {
        category: category || "all",
        search: search || "",
        grade: filters.grade || "all",
        classId: classId || undefined,
        isCompulsory,
        isActive: isActive ?? true,
      },
    };
  }

  async getSubjectById(id: string) {
    const subject = await subjectRepository.findById(id);
    if (!subject) {
      throw createServiceError("Subject not found", 404);
    }

    return toLegacySubject(subject);
  }

  async updateSubject(id: string, data: UpdateSubjectDto) {
    const subject = await subjectRepository.findById(id);

    if (!subject) {
      throw createServiceError("Subject not found", 404);
    }

    const targetClassId = data.classId || subject.classId;

    if (data.code && data.code.toUpperCase() !== subject.code) {
      const existingCode = await subjectRepository.findCodeInClass(
        data.code.toUpperCase().trim(),
        targetClassId,
        id
      );

      if (existingCode) {
        throw createServiceError("Subject with this code already exists for this class", 409);
      }
    }

    if (data.name && data.name.toLowerCase() !== subject.name.toLowerCase()) {
      const existingName = await subjectRepository.findNameInClass(data.name.trim(), targetClassId, id);

      if (existingName) {
        throw createServiceError("Subject with this name already exists for this class", 409);
      }
    }

    const updated = await subjectRepository.updateById(id, {
      ...data,
      ...(data.code ? { code: data.code.toUpperCase().trim() } : {}),
    });

    return toLegacySubject(updated);
  }

  async deleteSubject(id: string) {
    const subject = await subjectRepository.findById(id);
    if (!subject) {
      throw createServiceError("Subject not found", 404);
    }

    await subjectRepository.softDeleteById(id);
    return { message: "Subject deleted successfully" };
  }

  async permanentlyDeleteSubject(id: string) {
    const subject = await subjectRepository.findById(id);
    if (!subject) {
      throw createServiceError("Subject not found", 404);
    }

    await subjectRepository.permanentlyDeleteById(id);
    return { message: "Subject permanently deleted" };
  }

  normalizeFilters(query: SubjectQueryDto): SubjectFilters {
    return {
      category: query.category || undefined,
      search: query.search || undefined,
      grade: query.grade || undefined,
      classId: query.classId || undefined,
      isCompulsory: query.isCompulsory,
      isActive: query.isActive,
    };
  }
}

export { createServiceError };
export const subjectService = new SubjectService();
