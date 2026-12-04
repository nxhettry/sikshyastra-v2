import {
  ClassTestRecord,
  classTestRepository,
} from "./class-test.repo";
import type {
  CreateClassTestDto,
  ListClassTestFiltersDto,
  UpdateClassTestDto,
  UpsertResultsDto,
} from "./class-test.dto";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const parseDate = (value: string, field: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError(`Invalid ${field}`, 400);
  }
  return parsed;
};

class ClassTestService {
  async create(data: CreateClassTestDto, actorId: string): Promise<ClassTestRecord> {
    return classTestRepository.create({
      classId: data.classId,
      sectionId: data.sectionId ?? null,
      subjectId: data.subjectId,
      teacherId: actorId,
      academicYear: data.academicYear,
      title: data.title,
      testDate: parseDate(data.testDate, "testDate"),
      fullMarks: data.fullMarks,
      passMarks: data.passMarks ?? null,
      notes: data.notes ?? null,
      createdBy: actorId,
      updatedBy: actorId,
    });
  }

  async getById(id: string): Promise<ClassTestRecord> {
    const test = await classTestRepository.findById(id);
    if (!test) throw createServiceError("Class test not found", 404);
    return test;
  }

  /** Own-test guard: a teacher may only touch tests they created; an admin (isAdmin=true) may touch any. */
  private assertCanModify(test: ClassTestRecord, actorId: string, isAdmin: boolean) {
    if (isAdmin) return;
    if (test.teacherId !== actorId) {
      throw createServiceError("You can only modify your own class tests", 403);
    }
  }

  async update(
    id: string,
    data: UpdateClassTestDto,
    actorId: string,
    isAdmin: boolean
  ): Promise<ClassTestRecord> {
    const test = await this.getById(id);
    this.assertCanModify(test, actorId, isAdmin);
    if (test.status === "published") {
      throw createServiceError("Published class tests cannot be edited", 409);
    }

    const patch: Record<string, unknown> = { updatedBy: actorId };
    if (data.title !== undefined) patch.title = data.title;
    if (data.testDate !== undefined) patch.testDate = parseDate(data.testDate, "testDate");
    if (data.fullMarks !== undefined) patch.fullMarks = data.fullMarks;
    if (data.passMarks !== undefined) patch.passMarks = data.passMarks;
    if (data.notes !== undefined) patch.notes = data.notes;

    return classTestRepository.updateById(id, patch);
  }

  async delete(id: string, actorId: string, isAdmin: boolean) {
    const test = await this.getById(id);
    this.assertCanModify(test, actorId, isAdmin);
    await classTestRepository.deleteById(id);
    return { message: "Class test deleted" };
  }

  async publish(id: string, actorId: string, isAdmin: boolean): Promise<ClassTestRecord> {
    const test = await this.getById(id);
    this.assertCanModify(test, actorId, isAdmin);
    if (test.results.length === 0) {
      throw createServiceError("Enter at least one result before publishing", 400);
    }
    return classTestRepository.updateById(id, { status: "published", updatedBy: actorId });
  }

  async list(filters: ListClassTestFiltersDto) {
    const where: Record<string, unknown> = {};
    if (filters.classId) where.classId = filters.classId;
    if (filters.sectionId) where.sectionId = filters.sectionId;
    if (filters.subjectId) where.subjectId = filters.subjectId;
    if (filters.teacherId) where.teacherId = filters.teacherId;
    if (filters.academicYear) where.academicYear = filters.academicYear;
    if (filters.status) where.status = filters.status;

    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    const [items, total] = await Promise.all([
      classTestRepository.findMany(where, limit, offset),
      classTestRepository.count(where),
    ]);

    return { items, total, limit, offset };
  }

  async getRoster(id: string) {
    const test = await this.getById(id);
    return classTestRepository.findRosterWithResults(id, test.classId, test.sectionId);
  }

  async upsertResults(
    id: string,
    data: UpsertResultsDto,
    actorId: string,
    isAdmin: boolean
  ): Promise<ClassTestRecord> {
    const test = await this.getById(id);
    this.assertCanModify(test, actorId, isAdmin);
    if (test.status === "published") {
      throw createServiceError("Published class tests cannot be edited — unlock is not supported yet", 409);
    }

    for (const result of data.results) {
      if (!result.isAbsent && result.marksObtained != null && result.marksObtained > test.fullMarks) {
        throw createServiceError(
          `Marks for student ${result.studentId} cannot exceed full marks (${test.fullMarks})`,
          400
        );
      }
    }

    for (const result of data.results) {
      await classTestRepository.upsertResult(id, result.studentId, {
        marksObtained: result.isAbsent ? null : result.marksObtained ?? null,
        isAbsent: result.isAbsent ?? false,
        remarks: result.remarks ?? null,
      });
    }

    return this.getById(id);
  }

  async getMyResults(studentId: string) {
    return classTestRepository.findResultsByStudent(studentId, {
      classTest: { status: "published" },
    });
  }
}

export const classTestService = new ClassTestService();
