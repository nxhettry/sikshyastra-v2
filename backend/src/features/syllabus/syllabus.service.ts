import {
  CreateSyllabusDto,
  ListSyllabiQueryDto,
  UpdateSyllabusDto,
} from "./syllabus.dto";
import { SyllabusRecord, syllabusRepository } from "./syllabus.repo";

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

const getSubjectRef = (subjectId: SyllabusRecord["subjectId"]) => {
  if (typeof subjectId === "object" && subjectId !== null && "_id" in subjectId) {
    return String(subjectId._id);
  }

  return String(subjectId);
};

class SyllabusService {
  async createOrUpdateSyllabus(data: CreateSyllabusDto) {
    const subject = await syllabusRepository.findSubjectById(data.subjectId);
    if (!subject) {
      throw createServiceError("Subject not found", 404);
    }

    const existingSyllabus = await syllabusRepository.findActiveBySubjectAndClass(
      data.subjectId,
      data.classId
    );

    if (existingSyllabus) {
      const updated = await syllabusRepository.appendUnitsAndUpdate(
        String(existingSyllabus.id),
        data.units,
        data.courseTitle,
        data.academicYear
      );

      if (!updated) {
        throw createServiceError("Failed to update syllabus", 500);
      }

      return {
        syllabus: updated,
        message: "Syllabus updated successfully",
        statusCode: 200,
      };
    }

    const created = await syllabusRepository.create(data);

    return {
      syllabus: created,
      message: "Syllabus created successfully",
      statusCode: 201,
    };
  }

  async getSyllabi(filters: ListSyllabiQueryDto) {
    const syllabi = await syllabusRepository.findAllActive(filters);

    const mergedSyllabi: SyllabusRecord[] = [];
    const syllabusMap = new Map<string, SyllabusRecord>();

    for (const syllabus of syllabi) {
      const key = `${getSubjectRef(syllabus.subjectId)}_${String(syllabus.classId)}`;

      if (syllabusMap.has(key)) {
        const existing = syllabusMap.get(key);
        if (existing && Array.isArray(existing.units) && Array.isArray(syllabus.units)) {
          existing.units.push(...syllabus.units);
        }
      } else {
        syllabusMap.set(key, { ...syllabus });
      }
    }

    syllabusMap.forEach((syllabus) => {
      mergedSyllabi.push(syllabus);
    });

    return {
      syllabi: mergedSyllabi,
      total: mergedSyllabi.length,
    };
  }

  async updateSyllabus(syllabusId: string, data: UpdateSyllabusDto) {
    const existingSyllabus = await syllabusRepository.findById(syllabusId);
    if (!existingSyllabus || !existingSyllabus.isActive) {
      throw createServiceError("Syllabus not found", 404);
    }

    const currentSubjectId = getSubjectRef(existingSyllabus.subjectId);
    const targetSubjectId = data.subjectId || currentSubjectId;
    const targetClassId = data.classId || existingSyllabus.classId;

    if (data.subjectId && data.subjectId !== currentSubjectId) {
      const subject = await syllabusRepository.findSubjectById(data.subjectId);
      if (!subject) {
        throw createServiceError("Subject not found", 404);
      }
    }

    const conflictingSyllabus = await syllabusRepository.findActiveBySubjectAndClass(
      targetSubjectId,
      targetClassId,
      syllabusId
    );

    if (conflictingSyllabus) {
      throw createServiceError(
        "Another active syllabus already exists for this subject and class",
        409
      );
    }

    const updated = await syllabusRepository.updateById(syllabusId, {
      ...data,
      subjectId: targetSubjectId,
      classId: targetClassId,
    });

    return updated;
  }

  async deleteSyllabus(syllabusId: string, permanent = false) {
    const syllabus = await syllabusRepository.findById(syllabusId);
    if (!syllabus) {
      throw createServiceError("Syllabus not found", 404);
    }

    if (permanent) {
      await syllabusRepository.permanentlyDeleteById(syllabusId);
      return { message: "Syllabus permanently deleted" };
    }

    if (!syllabus.isActive) {
      throw createServiceError("Syllabus not found", 404);
    }

    await syllabusRepository.softDeleteById(syllabusId);
    return { message: "Syllabus deleted successfully" };
  }
}

export { createServiceError };
export const syllabusService = new SyllabusService();
