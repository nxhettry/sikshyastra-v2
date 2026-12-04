import { Prisma } from "@prisma/client";
import {
  CreateClassDto,
  CreateManyClassesDto,
  ListClassesQueryDto,
  UpdateClassDto,
  classIdParamSchema,
} from "./class.dto";
import prisma from "../../lib/prisma";
import {
  ClassRecord,
  ParentClassLite,
  SubjectLite,
  UserLite,
  classRepository,
} from "./class.repo";

export interface ClassFilters {
  grade?: string;
  academicYear?: string;
  batchId?: string;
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

const toSubjectMap = (subjects: SubjectLite[]) => {
  const map = new Map<string, SubjectLite[]>();

  for (const subject of subjects) {
    const existing = map.get(subject.classId) || [];
    existing.push(subject);
    map.set(subject.classId, existing);
  }

  return map;
};

const toUserMap = (users: UserLite[]) => {
  return new Map(users.map((user) => [user.id, user]));
};

const toParentMap = (parents: ParentClassLite[]) => {
  return new Map(parents.map((parent) => [parent.id, parent]));
};

const toLegacySubject = (subject: SubjectLite) => {
  return {
    _id: subject.id,
    id: subject.id,
    name: subject.name,
    code: subject.code,
    category: subject.category,
    isCompulsory: subject.isCompulsory,
  };
};

const toLegacyClass = (
  classRow: ClassRecord,
  options?: {
    classTeacher?: UserLite | null;
    parentClass?: ParentClassLite | null;
    subjects?: SubjectLite[];
  }
) => {
  return {
    _id: classRow.id,
    id: classRow.id,
    name: classRow.name,
    grade: classRow.grade,
    academicYear: classRow.academicYear,
    batchId: classRow.batchId,
    capacity: classRow.capacity,
    classTeacher: options?.classTeacher
      ? {
          _id: options.classTeacher.id,
          fullname: options.classTeacher.fullname,
          email: options.classTeacher.email || "",
        }
      : classRow.classTeacher,
    description: classRow.description || "",
    parentClass: options?.parentClass
      ? {
          _id: options.parentClass.id,
          name: options.parentClass.name,
          grade: options.parentClass.grade,
        }
      : classRow.parentClass,
    subjects: (options?.subjects || []).map(toLegacySubject),
    isActive: classRow.isActive,
    createdAt: classRow.createdAt,
    updatedAt: classRow.updatedAt,
  };
};

class ClassService {
  private assertValidClassId(classId: string) {
    const parsed = classIdParamSchema.safeParse(classId);
    if (!parsed.success) {
      throw createServiceError("Invalid class ID format", 400);
    }
  }

  private normalizeOptionalString(value: string | undefined) {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private async resolveParentClass(parentClassId: string) {
    const parentClass = await classRepository.findById(parentClassId);

    if (!parentClass) {
      throw createServiceError("Parent class not found", 409);
    }

    if (parentClass.parentClass) {
      throw createServiceError("Cannot create a section of a section", 409);
    }

    return parentClass;
  }

  async createClass(data: CreateClassDto) {
    if ((data as any).isSection && !data.parentClass) {
      throw createServiceError("Parent class is required when creating a section", 400);
    }
    let resolvedBatchId: string | null = null;
    let resolvedAcademicYear = data.academicYear;

    if (data.parentClass) {
      const parentClass = await this.resolveParentClass(data.parentClass);
      resolvedBatchId = parentClass.batchId;
      resolvedAcademicYear = parentClass.academicYear;
    }

    if (!resolvedBatchId && data.batchId) {
      resolvedBatchId = data.batchId;
    }

    if (!resolvedBatchId) {
      throw createServiceError("Batch is required", 409);
    }

    const existingClass = await classRepository.findNameConflict({
      name: data.name.trim(),
      grade: data.grade,
      academicYear: resolvedAcademicYear,
      batchId: resolvedBatchId,
      parentClass: data.parentClass || null,
    });

    if (existingClass) {
      throw createServiceError(
        "A class with this name already exists for the same grade and academic year",
        409
      );
    }

    const created = await classRepository.create({
      name: data.name.trim(),
      grade: data.grade,
      academicYear: resolvedAcademicYear,
      batchId: resolvedBatchId,
      capacity: data.capacity ?? 40,
      classTeacher: this.normalizeOptionalString(data.classTeacher) ?? null,
      description: data.description?.trim() || "",
      parentClass: data.parentClass || null,
      isActive: data.isActive ?? true,
    });

    return toLegacyClass(created, {
      subjects: [],
    });
  }

  async createManyClasses(data: CreateManyClassesDto) {
    if ((data as any).isSection && !data.parentClass) {
      throw createServiceError("Parent class is required when creating a section", 400);
    }
    // Normalize names: trim, filter empty, dedup case-insensitive (keep first casing) — unlimited count
    const rawNames = data.names.map((n) => n.trim()).filter((n) => n.length > 0);
    if (rawNames.length === 0) {
      throw createServiceError("Provide at least one valid name", 400);
    }
    const seen = new Set<string>();
    const names: string[] = [];
    const dupInPayload: string[] = [];
    for (const n of rawNames) {
      const key = n.toLowerCase();
      if (seen.has(key)) {
        dupInPayload.push(n);
        continue;
      }
      seen.add(key);
      names.push(n);
    }
    if (dupInPayload.length > 0) {
      throw createServiceError(
        `Duplicate names in request: ${dupInPayload.join(", ")}`,
        409,
        { duplicates: dupInPayload }
      );
    }

    let resolvedParent: ClassRecord | null = null;
    let resolvedBatchId: string | null = null;
    let resolvedAcademicYear = data.academicYear;

    if (data.parentClass) {
      resolvedParent = await this.resolveParentClass(data.parentClass);
      resolvedBatchId = resolvedParent.batchId;
      resolvedAcademicYear = resolvedParent.academicYear;
    }
    if (!resolvedBatchId && data.batchId) {
      resolvedBatchId = data.batchId;
    }
    if (!resolvedBatchId) {
      throw createServiceError("Batch is required", 409);
    }

    // Pre-check all name conflicts: all-or-nothing — fail before any create
    const conflicts: string[] = [];
    for (const name of names) {
      const existing = await classRepository.findNameConflict({
        name,
        grade: data.grade,
        academicYear: resolvedAcademicYear,
        batchId: resolvedBatchId,
        parentClass: data.parentClass || null,
      });
      if (existing) conflicts.push(name);
    }
    if (conflicts.length > 0) {
      throw createServiceError(
        `A class/section with these names already exists: ${conflicts.join(", ")}`,
        409,
        { conflicts }
      );
    }

    // Transactional creation — unlimited count
    const createdRows = await (prisma as any).$transaction(async (tx: any) => {
      const classModel = (tx as any).class ?? (prisma as any).class;
      const rows: ClassRecord[] = [];
      for (const name of names) {
        const row = await classModel.create({
          data: {
            name,
            grade: data.grade,
            academicYear: resolvedAcademicYear,
            batchId: resolvedBatchId,
            capacity: data.capacity ?? 40,
            classTeacher: this.normalizeOptionalString(data.classTeacher) ?? null,
            description: data.description?.trim() || "",
            parentClass: data.parentClass || null,
            isActive: data.isActive ?? true,
          },
        });
        rows.push(row as ClassRecord);
      }
      return rows;
    });

    const legacy = createdRows.map((r: ClassRecord) => toLegacyClass(r, { subjects: [] }));
    return { created: legacy, count: legacy.length };
  }

  async getClasses(filters: ClassFilters) {
    const { grade, academicYear, batchId, search, isActive } = filters;

    const where: Prisma.ClassWhereInput = {};

    if (grade && grade !== "all") {
      where.grade = grade;
    }

    if (academicYear && academicYear !== "all") {
      where.academicYear = academicYear;
    }

    if (batchId && batchId !== "all") {
      where.batchId = batchId;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    } else {
      where.isActive = true;
    }

    if (search && search.trim() !== "") {
      where.name = {
        contains: search.trim(),
        mode: "insensitive",
      };
    }

    const classes = await classRepository.findMany(where as unknown as Record<string, unknown>);
    const classIds = classes.map((row) => row.id);

    const [subjects, users, parents] = await Promise.all([
      classRepository.findSubjectsByClassIds(classIds),
      classRepository.findUsersByIds(
        Array.from(new Set(classes.map((row) => row.classTeacher).filter(Boolean))) as string[]
      ),
      classRepository.findParentsByIds(
        Array.from(new Set(classes.map((row) => row.parentClass).filter(Boolean))) as string[]
      ),
    ]);

    const subjectsByClass = toSubjectMap(subjects);
    const usersById = toUserMap(users);
    const parentsById = toParentMap(parents);

    const classesWithSubjects = classes.map((classRow) => {
      const classTeacher = classRow.classTeacher
        ? usersById.get(classRow.classTeacher) || null
        : null;
      const parentClass = classRow.parentClass
        ? parentsById.get(classRow.parentClass) || null
        : null;

      return toLegacyClass(classRow, {
        subjects: subjectsByClass.get(classRow.id) || [],
        classTeacher,
        parentClass,
      });
    });

    return {
      classes: classesWithSubjects,
      total: classesWithSubjects.length,
      filters: {
        grade: grade || "all",
        academicYear: academicYear || "all",
        batchId: batchId || "all",
        search: search || "",
        isActive: isActive ?? true,
      },
    };
  }

  async getClassById(id: string) {
    this.assertValidClassId(id);

    const classRow = await classRepository.findById(id);
    if (!classRow) {
      throw createServiceError("Class not found", 404);
    }

    const [subjects, users, parents] = await Promise.all([
      classRepository.findSubjectsByClassIds([id]),
      classRepository.findUsersByIds(classRow.classTeacher ? [classRow.classTeacher] : []),
      classRepository.findParentsByIds(classRow.parentClass ? [classRow.parentClass] : []),
    ]);

    const classTeacher = classRow.classTeacher ? users[0] || null : null;
    const parentClass = classRow.parentClass ? parents[0] || null : null;

    return toLegacyClass(classRow, {
      subjects,
      classTeacher,
      parentClass,
    });
  }

  async updateClass(id: string, data: UpdateClassDto) {
    this.assertValidClassId(id);

    const existingClass = await classRepository.findById(id);
    if (!existingClass) {
      throw createServiceError("Class not found", 404);
    }

    let resolvedParentClass: ClassRecord | null = null;

    if (data.parentClass !== undefined && data.parentClass) {
      if (data.parentClass === id) {
        throw createServiceError("A class cannot be its own parent", 409);
      }

      resolvedParentClass = await this.resolveParentClass(data.parentClass);
    }

    const nextParentClass =
      data.parentClass !== undefined
        ? this.normalizeOptionalString(data.parentClass) || null
        : existingClass.parentClass;

    const nextBatchId =
      data.batchId !== undefined
        ? this.normalizeOptionalString(data.batchId) || null
        : existingClass.batchId;

    const nextAcademicYear =
      resolvedParentClass?.academicYear ||
      (data.academicYear !== undefined && !nextBatchId
        ? data.academicYear
        : existingClass.academicYear);

    if (data.name && data.name.trim().toLowerCase() !== existingClass.name.toLowerCase()) {
      const existingName = await classRepository.findNameConflict({
        name: data.name.trim(),
        grade: data.grade || existingClass.grade,
        academicYear: nextAcademicYear,
        batchId: resolvedParentClass?.batchId || nextBatchId,
        parentClass: resolvedParentClass?.id || nextParentClass,
        excludeId: id,
      });

      if (existingName) {
        throw createServiceError(
          "A class with this name already exists for the same grade and academic year",
          409
        );
      }
    }

    const updated = await classRepository.updateById(id, {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.grade !== undefined ? { grade: data.grade } : {}),
      ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
      ...(data.classTeacher !== undefined
        ? { classTeacher: this.normalizeOptionalString(data.classTeacher) || null }
        : {}),
      ...(data.description !== undefined ? { description: data.description.trim() || "" } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.batchId !== undefined
        ? { batchId: this.normalizeOptionalString(data.batchId) || null }
        : {}),
      ...(data.parentClass !== undefined
        ? { parentClass: this.normalizeOptionalString(data.parentClass) || null }
        : {}),
      ...(resolvedParentClass
        ? {
            parentClass: resolvedParentClass.id,
            batchId: resolvedParentClass.batchId,
            academicYear: resolvedParentClass.academicYear,
          }
        : {}),
      ...(data.academicYear !== undefined && !nextBatchId
        ? { academicYear: data.academicYear }
        : {}),
    });

    return toLegacyClass(updated, {
      subjects: [],
    });
  }

  async deleteClass(id: string) {
    this.assertValidClassId(id);

    const classRow = await classRepository.findById(id);
    if (!classRow) {
      throw createServiceError("Class not found", 404);
    }

    if (!classRow.parentClass) {
      await classRepository.softDeleteSectionsByParentId(id);
    }

    await classRepository.softDeleteById(id);

    return { message: "Class deleted successfully" };
  }

  async permanentlyDeleteClass(id: string) {
    this.assertValidClassId(id);

    const classRow = await classRepository.findById(id);
    if (!classRow) {
      throw createServiceError("Class not found", 404);
    }

    if (!classRow.parentClass) {
      const sectionCount = await classRepository.countSectionsByParentId(id);
      if (sectionCount > 0) {
        throw createServiceError(
          "Cannot delete class with existing sections. Please delete all sections first.",
          409
        );
      }
    }

    await classRepository.permanentlyDeleteById(id);

    return { message: "Class permanently deleted" };
  }

  normalizeFilters(query: ListClassesQueryDto): ClassFilters {
    return {
      grade: query.grade || undefined,
      academicYear: query.academicYear || undefined,
      batchId: query.batchId || undefined,
      search: query.search || undefined,
      isActive: query.isActive,
    };
  }
}

export { createServiceError };
export const classService = new ClassService();
