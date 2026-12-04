import {
  CourseCreationDto,
  CourseUpdateDto,
  RenameLevelDto,
  courseIdParamSchema,
  periodsPerYearBySystem,
} from "./course.dto";
import { CourseRecord, LevelSpec, courseRepository } from "./course.repo";
import { courseSessionService, prepareSession } from "../accounting/course-session.service";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

// "annual" system labels its levels "Year N"; the term systems label them
// "Semester N" / "Trimester N" — this is only the *default* name, the
// Principal can rename any level afterwards (levelNames on create, or
// renameLevel later).
const defaultLevelLabel: Record<CourseCreationDto["system"], string> = {
  annual: "Year",
  semester: "Semester",
  trimester: "Trimester",
};

const buildLevelSpecs = (
  system: CourseCreationDto["system"],
  totalLevels: number,
  levelNames?: string[],
): LevelSpec[] => {
  const label = defaultLevelLabel[system];
  return Array.from({ length: totalLevels }, (_, i) => {
    const levelNumber = i + 1;
    const name = levelNames?.[i]?.trim() || `${label} ${levelNumber}`;
    return { name, levelNumber };
  });
};

class CourseService {
  async createCourse(data: CourseCreationDto, createdById?: string): Promise<CourseRecord> {
    const existing = await courseRepository.findByTitle(data.title);
    if (existing) {
      throw createServiceError("A course with this title already exists", 409);
    }

    const session = data.session ? { cycle: data.defaultBillingCycle, ...data.session } : null;
    if (session) prepareSession(session);

    const periodsPerYear = periodsPerYearBySystem[data.system];
    const totalLevels = data.durationYears * periodsPerYear;
    const levelUnit = data.system === "annual" ? "year" : data.system;
    const promotionCadence = data.system;

    let course: CourseRecord;
    try {
      course = await courseRepository.createWithLevels(
        {
          title: data.title,
          totalLevels,
          durationYears: data.durationYears,
          levelUnit,
          promotionCadence,
          isDefault: data.isDefault,
          defaultBillingCycle: data.defaultBillingCycle,
          createdBy: createdById,
        },
        buildLevelSpecs(data.system, totalLevels, data.levelNames),
      );
    } catch (error: any) {
      // findDefault() above is TOCTOU-racy under concurrent requests; the
      // partial unique index (Course_schoolId_isDefault_unique) is the real
      // backstop and raises P2002 here if two requests race.
      if (error?.code === "P2002" && data.isDefault) {
        throw createServiceError("Another course is already set as default. Unset it first.", 409);
      }
      throw error;
    }

    if (session && createdById) {
      await courseSessionService.saveSession(course.id, session, createdById, { skipWithoutYear: true });
    }
    return course;
  }

  async updateCourse(id: string, data: CourseUpdateDto, updaterId?: string): Promise<CourseRecord> {
    const parsed = courseIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid course ID format", 400);

    const existing = await courseRepository.findById(id);
    if (!existing) throw createServiceError("Course not found", 404);

    if (data.title && data.title !== existing.title) {
      const dup = await courseRepository.findByTitle(data.title);
      if (dup) throw createServiceError("A course with this title already exists", 409);
    }

    let totalLevelsOverride: number | undefined;

    // Safe edits only: duration may only shrink while the course has no
    // students yet (structure is still being set up). Once any student's
    // current class points into this course, shrinking is blocked — it
    // would remove a level that may already have data. Growing the
    // duration is always safe (it only appends new levels).
    if (data.durationYears !== undefined && existing.durationYears !== null) {
      if (data.durationYears < existing.durationYears) {
        const studentCount = await courseRepository.countStudentsInCourse(id);
        if (studentCount > 0) {
          throw createServiceError(
            "Cannot reduce this course's duration — students are already enrolled in it.",
            409,
          );
        }
        // No students yet: allow the shrink, but level cleanup (deleting the
        // now-excess top levels) isn't implemented here — reject outright
        // rather than silently leaving orphaned Class rows above the new
        // cutoff. The Principal should delete the course and recreate it
        // while it's still empty instead.
        throw createServiceError(
          "Reducing duration isn't supported yet — delete and recreate the course while it has no classes with data.",
          409,
        );
      }

      if (data.durationYears > existing.durationYears) {
        const periodsPerYear = existing.totalLevels / existing.durationYears;
        const newTotalLevels = Math.round(data.durationYears * periodsPerYear);
        const startLevel = (await courseRepository.findMaxLevelNumber(id)) + 1;
        const label = existing.levelUnit === "year" ? "Year" : existing.levelUnit === "semester" ? "Semester" : "Trimester";
        const newLevels: LevelSpec[] = Array.from({ length: newTotalLevels - existing.totalLevels }, (_, i) => ({
          name: `${label} ${startLevel + i}`,
          levelNumber: startLevel + i,
        }));

        await courseRepository.appendLevels(id, newLevels);
        totalLevelsOverride = newTotalLevels;
      }
    }

    try {
      const updated = await courseRepository.updateById(id, {
        ...data,
        ...(totalLevelsOverride !== undefined ? { totalLevels: totalLevelsOverride } : {}),
        updatedBy: updaterId,
      });
      const billingChanged =
        data.defaultBillingCycle !== undefined && data.defaultBillingCycle !== existing.defaultBillingCycle;
      if (billingChanged) await courseSessionService.rebuildSchedules(id);
      return updated;
    } catch (error: any) {
      if (error?.code === "P2002" && data.isDefault) {
        throw createServiceError("Another course is already set as default. Unset it first.", 409);
      }
      throw error;
    }
  }

  async renameLevel(courseId: string, classId: string, data: RenameLevelDto) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw createServiceError("Course not found", 404);

    const updated = await courseRepository.renameLevel(courseId, classId, data.name);
    if (!updated) throw createServiceError("Level not found on this course", 404);
    return updated;
  }

  async deleteCourse(id: string): Promise<{ message: string }> {
    const parsed = courseIdParamSchema.safeParse(id);
    if (!parsed.success) throw createServiceError("Invalid course ID format", 400);

    const existing = await courseRepository.findById(id);
    if (!existing) throw createServiceError("Course not found", 404);
    if (existing.isDefault) throw createServiceError("Cannot delete the default course. Unset default first.", 409);

    const [classCount, batchCount] = await Promise.all([
      courseRepository.countClasses(id),
      courseRepository.countBatches(id),
    ]);
    if (classCount > 0 || batchCount > 0) {
      throw createServiceError(
        "Cannot delete a course with existing classes or batches. Reassign or remove them first.",
        409,
      );
    }

    await courseRepository.deleteById(id);
    return { message: "Course deleted successfully" };
  }

  async getCourses(): Promise<CourseRecord[]> {
    return courseRepository.findMany();
  }
}

export { createServiceError };
export const courseService = new CourseService();
