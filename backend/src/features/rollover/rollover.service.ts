import { compareStudentOrder } from "../../lib/student-order";
import { courseRepository } from "../course/course.repo";
import { enrollmentRepository, EnrollmentRecord } from "../enrollment/enrollment.repo";
import { academicYearRepository } from "../academic-year/academic-year.repo";
import { accountingService } from "../accounting/accounting.service";
import { randomUUID } from "crypto";
import { academicTermService } from "../academic-term/academic-term.service";
import { CommitRolloverInput } from "./rollover.dto";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

type RolloverStudent = {
  studentUserId: string;
  fullname: string;
  rollNumber: string | null;
  sectionId: string | null;
  sectionName: string | null;
};

type RolloverGroup = {
  sourceClassId: string;
  sourceClassName: string;
  levelNumber: number | null;
  isFinalLevel: boolean;
  targetClassId: string | null;
  targetClassName: string | null;
  batchId: string;
  batchName: string;
  students: RolloverStudent[];
};

// Loads every CURRENT enrollment across a course's levels in one pass — the
// shared first step of both preview (read-only) and commit (which re-derives
// the same groups, filtered to the students the principal actually included,
// rather than trusting client-supplied class/batch targets).
async function loadCourseLevelEnrollments(courseId: string) {
  const course = await courseRepository.findById(courseId);
  if (!course) throw createServiceError("Course not found", 404);

  const levels = course.classes ?? [];
  const enrollmentsByLevel = await Promise.all(levels.map((level) => enrollmentRepository.findCurrentByClass(level.id)));

  const allEnrollments = enrollmentsByLevel.flat();
  const studentIds = [...new Set(allEnrollments.map((e) => e.studentUserId))];
  const batchIds = [...new Set(allEnrollments.map((e) => e.batchId))];
  const sectionIds = [
    ...new Set(allEnrollments.map((e) => e.sectionId).filter((id): id is string => Boolean(id))),
  ];

  const [users, batches, sections] = await Promise.all([
    enrollmentRepository.findUsersByIds(studentIds),
    enrollmentRepository.findBatchesByIds(batchIds),
    enrollmentRepository.findClassesByIds(sectionIds),
  ]);

  const userById = new Map(users.map((u) => [u.id, u]));
  const batchById = new Map(batches.map((b) => [b.id, b]));
  const sectionById = new Map(sections.map((s) => [s.id, s]));

  return { course, levels, enrollmentsByLevel, userById, batchById, sectionById };
}

function toGroups(
  levels: { id: string; name: string; levelNumber: number | null }[],
  enrollmentsByLevel: EnrollmentRecord[][],
  userById: Map<string, { id: string; fullname: string }>,
  batchById: Map<string, { id: string; name: string }>,
  sectionById: Map<string, { id: string; name: string }>,
): RolloverGroup[] {
  const groups: RolloverGroup[] = [];

  levels.forEach((level, index) => {
    const isFinalLevel = index === levels.length - 1;
    const targetLevel = isFinalLevel ? null : levels[index + 1];
    const enrollments = enrollmentsByLevel[index];

    const byBatch = new Map<string, EnrollmentRecord[]>();
    for (const enrollment of enrollments) {
      const bucket = byBatch.get(enrollment.batchId);
      if (bucket) bucket.push(enrollment);
      else byBatch.set(enrollment.batchId, [enrollment]);
    }

    for (const [batchId, batchEnrollments] of byBatch) {
      groups.push({
        sourceClassId: level.id,
        sourceClassName: level.name,
        levelNumber: level.levelNumber,
        isFinalLevel,
        targetClassId: targetLevel?.id ?? null,
        targetClassName: targetLevel?.name ?? null,
        batchId,
        batchName: batchById.get(batchId)?.name ?? "Unknown batch",
        students: batchEnrollments
          .map((e) => ({
            studentUserId: e.studentUserId,
            fullname: userById.get(e.studentUserId)?.fullname ?? "Unknown student",
            rollNumber: e.rollNumber,
            sectionId: e.sectionId,
            sectionName: e.sectionId ? (sectionById.get(e.sectionId)?.name ?? null) : null,
          }))
          .sort((a,b) => compareStudentOrder({ id:a.studentUserId,name:a.fullname,roll:a.rollNumber,sectionId:a.sectionId,sectionName:a.sectionName },{ id:b.studentUserId,name:b.fullname,roll:b.rollNumber,sectionId:b.sectionId,sectionName:b.sectionName })),
      });
    }
  });

  return groups;
}

class RolloverService {
  /** Read-only: every course level's currently-enrolled students, grouped by batch, with each group's proposed move (next level, or graduate at the final level). Nothing is written. */
  async previewRollover(courseId: string) {
    const { course, levels, enrollmentsByLevel, userById, batchById, sectionById } =
      await loadCourseLevelEnrollments(courseId);

    const groups = toGroups(levels, enrollmentsByLevel, userById, batchById, sectionById);
    const totalStudents = groups.reduce((sum, g) => sum + g.students.length, 0);

    return { courseId, courseTitle: course.title, groups, totalStudents };
  }

  /**
   * Commits the rollover for exactly the students the principal included.
   * Re-derives each student's source class, target class (or graduation),
   * and batch server-side from the current enrollment data — the client only
   * ever sends which students to move, never where. Delegates the actual
   * admission/GL/StudentProfile/StudentEnrollment writes to
   * `accountingService.promoteStudents`, one call per (source level, batch)
   * group, exactly the engine the existing promotion UI already uses.
   */
  async commitRollover(courseId: string, input: CommitRolloverInput, actorId: string) {
    const targetAcademicYear = await academicYearRepository.findById(input.targetAcademicYearId);
    if (!targetAcademicYear) throw createServiceError("Target academic year not found", 404);

    const { course, levels, enrollmentsByLevel, userById, batchById, sectionById } =
      await loadCourseLevelEnrollments(courseId);

    const includedIds = new Set(input.includedStudentIds);
    const filteredEnrollmentsByLevel = enrollmentsByLevel.map((levelEnrollments) =>
      levelEnrollments.filter((e) => includedIds.has(e.studentUserId)),
    );
    const groups = toGroups(levels, filteredEnrollmentsByLevel, userById, batchById, sectionById);

    // Resolved once: every group in this run targets the same term, and the
    // run id tags every row written so the whole commit can be found — and
    // reversed — as one unit rather than student by student.
    const term = input.termId
      ? await academicTermService.getById(input.termId)
      : await academicTermService.resolveDefaultTerm(input.targetAcademicYearId);

    if (term.academicYearId !== input.targetAcademicYearId) {
      throw createServiceError("That term does not belong to the target academic year", 409);
    }

    const rolloverRunId = randomUUID();
    const reason = `Rollover — ${term.name}`;

    const combined: { studentId: string; success: boolean; skipped?: boolean; error?: string }[] = [];
    let succeeded = 0;
    let skipped = 0;
    let failed = 0;
    let enrollmentSyncFailed = 0;

    for (const group of groups) {
      if (group.students.length === 0) continue;

      const promotions = group.students.map((s) => ({ studentId: s.studentUserId, dueHandling: input.dueHandling }));

      const result = group.isFinalLevel
        ? await accountingService.promoteStudents(
            { promotions, rollNumberStrategy: "clear", isGraduation: true, reason } as any,
            actorId,
          )
        : await accountingService.promoteStudents(
            {
              promotions,
              classId: group.targetClassId!,
              sectionId: undefined,
              batchId: group.batchId,
              academicYear: targetAcademicYear.title,
              academicYearId: targetAcademicYear.id,
              termId: term.id,
              rolloverRunId,
              reason,
              rollNumberStrategy: "clear",
              isGraduation: false,
            } as any,
            actorId,
          );

      combined.push(...result.results);
      succeeded += result.succeeded;
      skipped += result.skipped;
      failed += result.failed;
      enrollmentSyncFailed += result.enrollmentSyncFailed ?? 0;
    }

    return {
      courseId,
      courseTitle: course.title,
      rolloverRunId,
      termId: term.id,
      termName: term.name,
      results: combined,
      succeeded,
      skipped,
      failed,
      enrollmentSyncFailed,
    };
  }
}

export { createServiceError };
export const rolloverService = new RolloverService();
