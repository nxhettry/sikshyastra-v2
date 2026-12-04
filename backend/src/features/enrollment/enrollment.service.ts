import { compareStudentOrder } from "../../lib/student-order";
import { CreateEnrollmentDto, TransferEnrollmentDto, WithdrawEnrollmentDto } from "./enrollment.dto";
import { EnrollmentRecord, JoinType, enrollmentRepository } from "./enrollment.repo";
import { academicTermService } from "../academic-term/academic-term.service";
import { placementRepository } from "../placement/placement.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const TERM_CONFLICT_MESSAGE =
  "This student is already enrolled for that term at a different level or batch. Correct the existing enrollment instead of promoting again.";

// The only writer of StudentProfile.classId/sectionId/batchId (via the
// repository's createAndActivate) and the only place a StudentEnrollment row
// gets created. Everything that moves a student — admission, a rollover, a
// transfer, a withdrawal — goes through here so the "one CURRENT row per
// student" invariant and the StudentProfile cache never drift apart.
class EnrollmentService {
  private async assertClassBelongsToBatchCourse(classId: string, batchId: string) {
    const [classRow, batch] = await Promise.all([
      enrollmentRepository.findClassById(classId),
      enrollmentRepository.findBatchById(batchId),
    ]);

    if (!classRow) throw createServiceError("Class not found", 404);
    if (!batch) throw createServiceError("Batch not found", 404);
    if (!classRow.isActive) throw createServiceError("This class is inactive", 409);
    if (!batch.isActive) throw createServiceError("This batch is inactive", 409);

    // A student can only ever be enrolled into a level of their own batch's
    // course — enrolling a BIT batch student into a CSIT class would break
    // every downstream assumption (subjects, fees, rollover) that the class
    // structure implies the course.
    if (classRow.courseId && batch.courseId && classRow.courseId !== batch.courseId) {
      throw createServiceError(
        `"${classRow.name}" does not belong to this student's course. Choose a class from "${batch.name}"'s own course.`,
        409,
      );
    }

    return { classRow, batch };
  }


  /**
   * The term an operation lands in — the one named explicitly, or the year's
   * default. Kept separate from resolvePlacement so callers can settle the
   * term (and short-circuit on an already-enrolled student) before anything
   * is written.
   */
  private async resolveTerm(academicYearId: string, termId?: string | null) {
    const term = termId
      ? await academicTermService.getById(termId)
      : await academicTermService.resolveDefaultTerm(academicYearId);

    if (term.academicYearId !== academicYearId) {
      throw createServiceError("That term does not belong to the selected academic year", 409, {
        termId: term.id,
        academicYearId,
      });
    }

    return term;
  }

  /**
   * The placement cell for a (batch, term), created on demand and idempotent
   * via the (schoolId, batchId, termId) unique constraint, so two students
   * admitted into the same batch/term concurrently share one cell rather
   * than racing.
   */
  private async resolvePlacement(input: {
    batchId: string;
    termId: string;
    classId: string;
    rolloverRunId?: string | null;
    actorId?: string;
  }) {
    const placement = await placementRepository.upsertCell({
      batchId: input.batchId,
      termId: input.termId,
      classId: input.classId,
      status: "ACTIVE",
      rolloverRunId: input.rolloverRunId ?? null,
      createdBy: input.actorId ?? null,
    });

    // An existing cell pinned to a different level means the caller is trying
    // to put one batch at two levels in the same term — the exact corruption
    // the unique constraint exists to prevent, surfaced as a clear error.
    if (placement.classId !== input.classId) {
      throw createServiceError(
        "This batch is already placed at a different level for that term. Roll the batch over instead of re-placing it.",
        409,
        { placementId: placement.id, existingClassId: placement.classId, requestedClassId: input.classId },
      );
    }

    return placement;
  }

  /** The common case: settle the term, then the cell it belongs to. */
  private async resolveTermAndPlacement(input: {
    academicYearId: string;
    batchId: string;
    classId: string;
    termId?: string | null;
    rolloverRunId?: string | null;
    actorId?: string;
  }) {
    const term = await this.resolveTerm(input.academicYearId, input.termId);
    const placement = await this.resolvePlacement({ ...input, termId: term.id });
    return { term, placement };
  }

  /** Admission's first enrollment for a student — the "initial" row, same reason ClassHistory already records. */
  async createInitialEnrollment(input: CreateEnrollmentDto, actorId: string): Promise<EnrollmentRecord> {
    const profile = await enrollmentRepository.findStudentProfileByUserId(input.studentUserId);
    if (!profile) throw createServiceError("Student profile not found", 404);

    const existingCurrent = await enrollmentRepository.findCurrentByStudent(input.studentUserId);
    if (existingCurrent) {
      throw createServiceError(
        "This student already has an active enrollment. Use transfer instead of creating a new one.",
        409,
      );
    }

    await this.assertClassBelongsToBatchCourse(input.classId, input.batchId);

    const { term, placement } = await this.resolveTermAndPlacement({
      academicYearId: input.academicYearId,
      batchId: input.batchId,
      classId: input.classId,
      termId: input.termId,
      actorId,
    });

    return enrollmentRepository.createAndActivate({
      studentUserId: input.studentUserId,
      batchId: input.batchId,
      classId: input.classId,
      sectionId: input.sectionId ?? null,
      academicYearId: input.academicYearId,
      termId: term.id,
      placementId: placement.id,
      rollNumber: input.rollNumber ?? null,
      status: "CURRENT",
      joinType: (input.joinType as JoinType | undefined) ?? "FRESH",
      promotedFromId: null,
      promotionBatchId: null,
      createdBy: actorId,
    });
  }

  /** A same-batch, same-academic-year move — a correction or a mid-year section reassignment, never a promotion. */
  async transferCurrentEnrollment(
    studentUserId: string,
    input: TransferEnrollmentDto,
    actorId: string,
  ): Promise<EnrollmentRecord> {
    const current = await enrollmentRepository.findCurrentByStudent(studentUserId);
    if (!current) throw createServiceError("Student has no active enrollment to transfer from", 404);

    await this.assertClassBelongsToBatchCourse(input.classId, current.batchId);

    // A transfer keeps the student in the same term; only the class (and so
    // the placement cell) changes. Reuse the existing cell when the class is
    // unchanged — a pure section move must not create a second cell.
    const placement =
      input.classId === current.classId
        ? { id: current.placementId }
        : (
            await this.resolveTermAndPlacement({
              academicYearId: current.academicYearId,
              batchId: current.batchId,
              classId: input.classId,
              termId: current.termId,
              actorId,
            })
          ).placement;

    return enrollmentRepository.createAndActivate(
      {
        studentUserId,
        batchId: current.batchId,
        classId: input.classId,
        sectionId: input.sectionId ?? null,
        academicYearId: current.academicYearId,
        termId: current.termId,
        placementId: placement.id,
        rollNumber: input.rollNumber ?? current.rollNumber,
        status: "CURRENT",
        joinType: "TRANSFER",
        promotedFromId: current.id,
        promotionBatchId: null,
        createdBy: actorId,
      },
      { closePreviousStatus: "TRANSFERRED" },
    );
  }

  /** Ends a student's active enrollment without opening a new one — they've left the school. */
  async withdraw(studentUserId: string, _input: WithdrawEnrollmentDto): Promise<{ message: string }> {
    const current = await enrollmentRepository.findCurrentByStudent(studentUserId);
    if (!current) throw createServiceError("Student has no active enrollment", 404);

    await enrollmentRepository.closeCurrent(studentUserId, "LEFT");
    return { message: "Enrollment ended" };
  }

  /**
   * Whether promoting this student would collide with an enrollment they
   * already hold for the target term. Callers that write to another store
   * first — the accounting promotion, which cannot share a transaction with
   * this layer — run it as a pre-flight so they never half-apply a promotion
   * this layer is about to refuse. Returns the reason, or null when clear.
   */
  async checkPromotionConflict(input: {
    studentUserId: string;
    academicYearId: string;
    classId: string;
    batchId: string;
    termId?: string | null;
  }): Promise<string | null> {
    const current = await enrollmentRepository.findCurrentByStudent(input.studentUserId);
    if (!current) return null;

    const term = await this.resolveTerm(input.academicYearId, input.termId);
    const existing = await enrollmentRepository.findByStudentAndTerm(input.studentUserId, term.id);
    if (!existing) return null;

    return existing.classId === input.classId && existing.batchId === input.batchId
      ? null
      : TERM_CONFLICT_MESSAGE;
  }

  /**
   * A promotion — the student moves up to a class/batch/academic-year for a
   * new term. Closes the existing CURRENT row (if any) as PROMOTED and opens
   * the new one, linked via promotedFromId. A student with no tracked
   * enrollment yet (common for students admitted before this table existed)
   * simply gets their first row instead of a 404 — there's nothing to close.
   */
  async promoteEnrollment(input: CreateEnrollmentDto, actorId: string): Promise<EnrollmentRecord> {
    const current = await enrollmentRepository.findCurrentByStudent(input.studentUserId);
    if (!current) {
      return this.createInitialEnrollment(input, actorId);
    }

    await this.assertClassBelongsToBatchCourse(input.classId, input.batchId);

    const term = await this.resolveTerm(input.academicYearId, input.termId);

    // Idempotency: the (student, term) unique constraint means a re-run of a
    // rollover would throw. A replay that asks for the row that already
    // exists is a no-op instead, which is what makes a whole run safe to
    // retry. It runs before the placement cell is touched so a replay writes
    // nothing at all — resolving the cell first would orphan it.
    //
    // A row that exists but disagrees with the request is NOT a replay: the
    // caller wants this student somewhere else for a term they are already
    // enrolled in, and one row per (student, term) is the whole point. Say so
    // rather than returning the stale row and reporting success.
    const existingForTerm = await enrollmentRepository.findByStudentAndTerm(input.studentUserId, term.id);
    if (existingForTerm) {
      if (existingForTerm.classId !== input.classId || existingForTerm.batchId !== input.batchId) {
        throw createServiceError(
          TERM_CONFLICT_MESSAGE,
          409,
          {
            enrollmentId: existingForTerm.id,
            existingClassId: existingForTerm.classId,
            existingBatchId: existingForTerm.batchId,
            requestedClassId: input.classId,
            requestedBatchId: input.batchId,
          },
        );
      }
      return existingForTerm;
    }

    const placement = await this.resolvePlacement({
      batchId: input.batchId,
      classId: input.classId,
      termId: term.id,
      rolloverRunId: input.rolloverRunId,
      actorId,
    });

    return enrollmentRepository.createAndActivate(
      {
        studentUserId: input.studentUserId,
        batchId: input.batchId,
        classId: input.classId,
        sectionId: input.sectionId ?? null,
        academicYearId: input.academicYearId,
        termId: term.id,
        placementId: placement.id,
        rollNumber: input.rollNumber ?? null,
        status: "CURRENT",
        joinType: "FRESH",
        promotedFromId: current.id,
        promotionBatchId: input.promotionBatchId ?? null,
        createdBy: actorId,
      },
      { closePreviousStatus: "PROMOTED" },
    );
  }

  /** Graduation — the student has finished the course's final level. Closes the CURRENT row, if any, with no replacement. */
  async graduateEnrollment(studentUserId: string): Promise<{ message: string } | null> {
    const current = await enrollmentRepository.findCurrentByStudent(studentUserId);
    if (!current) return null;

    await enrollmentRepository.closeCurrent(studentUserId, "GRADUATED");
    return { message: "Enrollment closed as graduated" };
  }

  async getCurrent(studentUserId: string) {
    return enrollmentRepository.findCurrentByStudent(studentUserId);
  }

  async getHistory(studentUserId: string) {
    return enrollmentRepository.findHistoryByStudent(studentUserId);
  }

  /** The class roster — every student CURRENTLY sitting in this class (and, optionally, this section), enriched with student name/contact and section name for display. Never computed from batch/admission year. */
  async getRoster(classId: string, sectionId?: string) {
    const enrollments = await enrollmentRepository.findCurrentByClass(classId, sectionId);
    if (enrollments.length === 0) return [];

    const studentIds = [...new Set(enrollments.map((e) => e.studentUserId))];
    const sectionIds = [...new Set(enrollments.map((e) => e.sectionId).filter((id): id is string => Boolean(id)))];
    const [users, sections] = await Promise.all([
      enrollmentRepository.findUsersByIds(studentIds),
      enrollmentRepository.findClassesByIds(sectionIds),
    ]);
    const userById = new Map(users.map((u) => [u.id, u]));
    const sectionById = new Map(sections.map((s) => [s.id, s]));

    return enrollments
      .map((e) => {
        const user = userById.get(e.studentUserId);
        return {
          enrollmentId: e.id,
          studentUserId: e.studentUserId,
          fullname: user?.fullname ?? "Unknown student",
          email: user?.email ?? null,
          phone: user?.phone ?? null,
          rollNumber: e.rollNumber,
          sectionId: e.sectionId,
          sectionName: e.sectionId ? (sectionById.get(e.sectionId)?.name ?? null) : null,
        };
      })
      .sort((a,b) => compareStudentOrder({id:a.studentUserId,name:a.fullname,roll:a.rollNumber,sectionName:a.sectionName,sectionId:a.sectionId},{id:b.studentUserId,name:b.fullname,roll:b.rollNumber,sectionName:b.sectionName,sectionId:b.sectionId}));
  }
}

export { createServiceError };
export const enrollmentService = new EnrollmentService();
