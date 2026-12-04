import {
  CreateExamInput,
  ExamFilters,
  ExamScheduleEntry,
  FinalizeExamInput,
  ResultEntryToggleInput,
  UpsertExamAssignmentsInput,
  UpdateExamAssignmentInput,
  AssignmentStatusInput,
  SaveDraftInput,
  UpdateExamInput,
  UpsertExamResultsInput,
  ExamResultFilters,
  CreateRetakeInput,
} from "./exam.dto";
import {
  examAuditLogRepo,
  examPrisma,
  examRepo,
  examResultAssignmentRepo,
  examResultRepo,
  examScheduleRepo,
  examVersionRepo,
} from "./exam.repo";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { TEACHING_ROLES } from "../rbac/rbac.config";
import { loadClassLabels, loadSubjectLabels } from "./exam-labels";
import { notifyAssignmentTeachers } from "./exam-assignment.notifier";
import { notifyStudentsAboutPublishedResults } from "./exam-result.notifier";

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

const buildAuditEntry = (
  examId: string,
  action: string,
  actor: string,
  metadata?: Record<string, unknown>
) => ({
  examId,
  action,
  actor,
  metadata: metadata ?? undefined,
});

type ActorContext = {
  userId: string;
  role: string;
  permissions?: string[];
};

const hasAnyPermission = (
  permissions: string[] | undefined,
  required: string[]
) => {
  if (!permissions || permissions.length === 0) return false;
  return required.some((perm) => permissions.includes(perm));
};

const isResultManager = (actor: ActorContext) =>
  hasAnyPermission(actor.permissions, ["results:manage", "results:review", "results:publish"]);

const uniqueResultPairs = (results: { classSectionId: string; subjectId: string }[]) => {
  const pairs = new Map<string, { classSectionId: string; subjectId: string }>();
  results.forEach(({ classSectionId, subjectId }) =>
    pairs.set(`${classSectionId}|${subjectId}`, { classSectionId, subjectId })
  );
  return [...pairs.values()];
};

const DRAFT_RESET = {
  status: "Draft",
  submittedAt: null,
  reviewedAt: null,
  approvedAt: null,
  publishedAt: null,
  lockedAt: null,
};

const serializeSchedule = (rows: Array<any>) =>
  rows.map((row) => ({
    id: row.id,
    examId: row.examId,
    classSectionId: row.classSectionId,
    examDate: row.examDate,
    subjectId: row.subjectId,
    startTime: row.startTime,
    endTime: row.endTime,
    room: row.room,
  }));

  const serializeExam = (exam: any) => ({
    id: exam.id,
    retakeOfId: exam.retakeOfId ?? null,
    retakeRound: exam.retakeRound ?? 0,
    title: exam.title,
    academicYear: exam.academicYear,
    startDate: exam.startDate,
    endDate: exam.endDate,
    description: exam.description ?? "",
    classSectionIds: exam.classSectionIds ?? [],
    dates: exam.dates ?? [],
    status: exam.status,
    finalized: exam.finalized,
    finalizedAt: exam.finalizedAt,
    allowEditsAfterFinalize: exam.allowEditsAfterFinalize,
    isCompleted: exam.isCompleted,
    completedAt: exam.completedAt,
    completedBy: exam.completedBy,
    resultEntryEnabled: exam.resultEntryEnabled,
    resultEntryEnabledAt: exam.resultEntryEnabledAt,
    resultEntryEnabledBy: exam.resultEntryEnabledBy,
    resultsPublishedAt: exam.resultsPublishedAt,
    resultsLockedAt: exam.resultsLockedAt,
    createdBy: exam.createdBy,
    updatedBy: exam.updatedBy,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
    schedules: exam.schedules ? serializeSchedule(exam.schedules) : undefined,
    versions: exam.versions,
    auditLogs: exam.auditLogs,
  });

class ExamService {
  async getRetakeCandidates(examId: string) {
    const schoolId = getCurrentSchoolId();
    const source = await examRepo.findFirst({ where: { id: examId, schoolId } });
    if (!source) throw createServiceError("Exam not found", 404);
    if (!source.resultsPublishedAt) throw createServiceError("Publish results before creating a retake", 409);
    const results = await examResultRepo.findMany({ where: { examId, publishedAt: { not: null } }, orderBy: { updatedAt: "desc" } });
    const latestByKey = new Map<string, any>();
    for (const result of results) latestByKey.set(`${result.studentId}|${result.subjectId}`, result);
    const candidates = [...latestByKey.values()].filter((r: any) => r.passStatus?.toLowerCase() === "fail" || r.isAbsent || (r.marksObtained != null && r.passMarks != null && r.marksObtained < r.passMarks));
    return { sourceExamId: examId, candidates: candidates.map((r) => ({ studentId: r.studentId, classSectionId: r.classSectionId, subjectId: r.subjectId, marksObtained: r.marksObtained, fullMarks: r.fullMarks, passMarks: r.passMarks })) };
  }

  async createRetake(examId: string, input: CreateRetakeInput, actorId: string) {
    const schoolId = getCurrentSchoolId();
    const source = await examRepo.findFirst({ where: { id: examId, schoolId }, include: { schedules: true } });
    if (!source) throw createServiceError("Exam not found", 404);
    if (!source.resultsPublishedAt) throw createServiceError("Publish results before creating a retake", 409);
    if (input.startDate > input.endDate) throw createServiceError("startDate must be before endDate", 400);
    const descendants = await examRepo.findMany({ where: { schoolId } });
    const chain = new Set<string>([examId]);
    let changed = true;
    while (changed) { changed = false; for (const e of descendants) if (e.retakeOfId && chain.has(e.retakeOfId) && !chain.has(e.id)) { chain.add(e.id); changed = true; } }
    const round = Math.max(0, ...(descendants as any[]).filter((e: any) => chain.has(e.id)).map((e: any) => e.retakeRound ?? 0)) + 1;
    const eligible = await this.getRetakeCandidates(examId);
    const eligibleKeys = new Set(eligible.candidates.map((r: any) => `${r.studentId}|${r.subjectId}`));
    for (const c of input.candidates) for (const subjectId of c.subjectIds) if (!eligibleKeys.has(`${c.studentId}|${subjectId}`)) throw createServiceError("Retake roster includes a student or subject that is not currently failed", 400);
    const candidateLimits = new Map(eligible.candidates.map((r: any) => [`${r.studentId}|${r.subjectId}`, { fullMarks: r.fullMarks, passMarks: r.passMarks }]));
    const classSectionIds = [...new Set(input.candidates.map((c) => c.classSectionId))];
    const dates = input.dates;
    this.validateScheduleEntries(classSectionIds, dates, input.schedules);
    return examPrisma.$transaction(async (tx: any) => {
      const exam = await tx.exam.create({ data: { schoolId, title: input.title ?? `${source.title} - Retake ${round}`, academicYear: source.academicYear, examType: source.examType, startDate: input.startDate, endDate: input.endDate, description: input.description ?? `Retake ${round} for ${source.title}`, classSectionIds, dates, retakeOfId: examId, retakeRound: round, createdBy: actorId } });
      const rosterRows = input.candidates.flatMap((c) => c.subjectIds.map((subjectId) => ({ examId: exam.id, studentId: c.studentId, classSectionId: c.classSectionId, subjectId, ...candidateLimits.get(`${c.studentId}|${subjectId}`) })));
      if (rosterRows.length) await tx.examResult.createMany({ data: rosterRows });
      const sourceAssignments = await tx.examResultAssignment.findMany({ where: { examId } });
      const rosterPairs = new Set(rosterRows.map((r: any) => `${r.classSectionId}|${r.subjectId}`));
      const copiedAssignments = sourceAssignments.filter((a: any) => rosterPairs.has(`${a.classSectionId}|${a.subjectId}`));
      if (copiedAssignments.length) await tx.examResultAssignment.createMany({ data: copiedAssignments.map((a: any) => ({ schoolId, examId: exam.id, classSectionId: a.classSectionId, subjectId: a.subjectId, teacherId: a.teacherId, canEditSubmitted: a.canEditSubmitted, status: "Draft", createdBy: actorId })) });
      if (input.schedules.length) await tx.examSchedule.createMany({ data: input.schedules.map((s) => ({ examId: exam.id, classSectionId: s.classSectionId, examDate: s.examDate, subjectId: s.subjectId ?? null, startTime: s.startTime ?? null, endTime: s.endTime ?? null, room: s.room ?? null })) });
      await tx.examAuditLog.create({ data: buildAuditEntry(exam.id, "retake_created", actorId, { parentExamId: examId, round, students: input.candidates.length, subjects: rosterRows.length, assignmentsCopied: copiedAssignments.length }) });
      return serializeExam(await tx.exam.findUnique({ where: { id: exam.id }, include: { schedules: true } }));
    });
  }

  async getBestResults(examId: string) {
    const schoolId = getCurrentSchoolId();
    const source = await examRepo.findFirst({ where: { id: examId, schoolId } });
    if (!source) throw createServiceError("Exam not found", 404);
    const exams = await examRepo.findMany({ where: { schoolId } });
    const examById = new Map((exams as any[]).map((e: any) => [e.id, e]));
    let rootId = examId;
    while (examById.get(rootId)?.retakeOfId && examById.has(examById.get(rootId).retakeOfId)) rootId = examById.get(rootId).retakeOfId;
    const chain = new Set<string>([rootId]);
    let changed = true;
    while (changed) { changed = false; for (const e of exams) if (e.retakeOfId && chain.has(e.retakeOfId) && !chain.has(e.id)) { chain.add(e.id); changed = true; } }
    const [attempts, attemptExams] = await Promise.all([
      examResultRepo.findMany({ where: { examId: { in: [...chain] }, publishedAt: { not: null } } }),
      examRepo.findMany({ where: { id: { in: [...chain] } }, select: { id: true, title: true, retakeRound: true } }),
    ]);
    const attemptTitles = new Map((attemptExams as any[]).map((e: any) => [e.id, { title: e.title, round: e.retakeRound }]));
    const best = new Map<string, any>();
    const score = (r: any) => r.marksObtained ?? ((r.theoryMarks ?? 0) + (r.practicalMarks ?? 0));
    for (const r of attempts) { const key = `${r.studentId}|${r.subjectId}`; const old = best.get(key); if (!old || score(r) > score(old)) best.set(key, r); }
    return { sourceExamId: examId, results: [...best.values()].map((r) => ({ ...r, attempt: attemptTitles.get(r.examId) ?? null })) };
  }

  async listExams(filters: ExamFilters) {
    const where: Record<string, unknown> = {};
    if (filters.academicYear) where.academicYear = filters.academicYear;
    if (filters.status) where.status = filters.status;
    if (typeof filters.finalized === "boolean") where.finalized = filters.finalized;
    if (filters.search) {
      where.title = { contains: filters.search, mode: "insensitive" };
    }

    const limit = filters.limit;
    const offset = filters.offset ?? 0;

    const [exams, total] = await Promise.all([
      examRepo.findMany({
        where,
        orderBy: { createdAt: "desc" },
        ...(limit ? { take: limit, skip: offset } : {}),
      }),
      limit ? examRepo.count({ where }) : Promise.resolve(undefined),
    ]);

    return {
      items: exams.map(serializeExam),
      total: total ?? exams.length,
      filters,
    };
  }

  async getExamById(examId: string) {
    const exam = await examRepo.findUnique({
      where: { id: examId },
      include: {
        schedules: true,
        versions: { orderBy: { createdAt: "desc" } },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 50 },
      },
    });

    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }

    return serializeExam(exam);
  }

  private validateScheduleEntries(
    classSectionIds: string[],
    dates: string[],
    schedules: ExamScheduleEntry[]
  ) {
    schedules.forEach((entry) => {
      if (!classSectionIds.includes(entry.classSectionId)) {
        throw createServiceError(
          `Schedule references classSectionId outside exam scope: ${entry.classSectionId}`,
          400
        );
      }
      if (!dates.includes(entry.examDate)) {
        throw createServiceError(
          `Schedule references examDate outside exam scope: ${entry.examDate}`,
          400
        );
      }
    });
  }

  async createExam(input: CreateExamInput, actorId: string) {
    if (input.startDate > input.endDate) {
      throw createServiceError("startDate must be before endDate", 400);
    }
    this.validateScheduleEntries(input.classSectionIds, input.dates, input.schedules);

    const created = await examPrisma.$transaction(async (tx: any) => {
      const exam = await tx.exam.create({
        data: {
          title: input.title,
          academicYear: input.academicYear,
          examType: input.examType ?? "TERMINAL",
          symbolPrefix: input.symbolPrefix ?? null,
          startDate: input.startDate,
          endDate: input.endDate,
          description: input.description ?? null,
          classSectionIds: input.classSectionIds,
          dates: input.dates,
          allowEditsAfterFinalize: input.allowEditsAfterFinalize ?? true,
          createdBy: actorId,
        },
      });

      if (input.schedules.length > 0) {
        await tx.examSchedule.createMany({
          data: input.schedules.map((entry) => ({
            examId: exam.id,
            classSectionId: entry.classSectionId,
            examDate: entry.examDate,
            subjectId: entry.subjectId ?? null,
            startTime: entry.startTime ?? null,
            endTime: entry.endTime ?? null,
            room: entry.room ?? null,
          })),
        });
      }

      await tx.examAuditLog.create({
        data: buildAuditEntry(exam.id, "exam_created", actorId, {
          title: exam.title,
        }),
      });

      return tx.exam.findUnique({
        where: { id: exam.id },
        include: { schedules: true, versions: true, auditLogs: true },
      });
    });

    return serializeExam(created);
  }

  async updateExam(examId: string, input: UpdateExamInput, actorId: string) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    if (exam.finalized && !exam.allowEditsAfterFinalize) {
      throw createServiceError("Exam is finalized and locked", 409);
    }

    if (input.startDate && input.endDate && input.startDate > input.endDate) {
      throw createServiceError("startDate must be before endDate", 400);
    }

    const nextClassSectionIds = input.classSectionIds ?? exam.classSectionIds;
    const nextDates = input.dates ?? exam.dates;
    if (input.schedules) {
      this.validateScheduleEntries(nextClassSectionIds, nextDates, input.schedules);
    }

    const updated = await examPrisma.$transaction(async (tx: any) => {
      const updateData: Record<string, unknown> = {
        updatedBy: actorId,
      };
      if (input.title !== undefined) updateData.title = input.title;
      if (input.academicYear !== undefined) updateData.academicYear = input.academicYear;
      if (input.examType !== undefined) updateData.examType = input.examType;
      if (input.symbolPrefix !== undefined) updateData.symbolPrefix = input.symbolPrefix;
      if (input.startDate !== undefined) updateData.startDate = input.startDate;
      if (input.endDate !== undefined) updateData.endDate = input.endDate;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.classSectionIds !== undefined) updateData.classSectionIds = input.classSectionIds;
      if (input.dates !== undefined) updateData.dates = input.dates;
      if (input.allowEditsAfterFinalize !== undefined)
        updateData.allowEditsAfterFinalize = input.allowEditsAfterFinalize;

      await tx.exam.update({
        where: { id: examId },
        data: updateData,
      });

      if (input.schedules !== undefined) {
        await tx.examSchedule.deleteMany({ where: { examId } });
        if (input.schedules.length > 0) {
          await tx.examSchedule.createMany({
            data: input.schedules.map((entry) => ({
              examId,
              classSectionId: entry.classSectionId,
              examDate: entry.examDate,
              subjectId: entry.subjectId ?? null,
              startTime: entry.startTime ?? null,
              endTime: entry.endTime ?? null,
              room: entry.room ?? null,
            })),
          });
        }
      }

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "exam_updated", actorId),
      });

      return tx.exam.findUnique({
        where: { id: examId },
        include: { schedules: true, versions: true, auditLogs: true },
      });
    });

    return serializeExam(updated);
  }

  async deleteExam(examId: string, actorId: string) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }

    await examPrisma.$transaction(async (tx: any) => {
      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "exam_deleted", actorId),
      });
      await tx.exam.delete({ where: { id: examId } });
    });

    return { id: examId, deleted: true };
  }

  async saveDraft(examId: string, input: SaveDraftInput, actorId: string) {
    const exam = await examRepo.findUnique({
      where: { id: examId },
      include: { schedules: true },
    });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }

    const version = await examPrisma.$transaction(async (tx: any) => {
      const created = await tx.examVersion.create({
        data: {
          examId,
          label: input.label ?? "Draft saved",
          status: "Draft",
          snapshot: {
            title: exam.title,
            academicYear: exam.academicYear,
            startDate: exam.startDate,
            endDate: exam.endDate,
            description: exam.description,
            classSectionIds: exam.classSectionIds,
            dates: exam.dates,
            schedules: exam.schedules,
            allowEditsAfterFinalize: exam.allowEditsAfterFinalize,
          },
          createdBy: actorId,
        },
      });

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "draft_saved", actorId, {
          versionId: created.id,
        }),
      });

      return created;
    });

    return version;
  }

  async finalizeExam(examId: string, input: FinalizeExamInput, actorId: string) {
    const exam = await examRepo.findUnique({
      where: { id: examId },
      include: { schedules: true },
    });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }

    const updated = await examPrisma.$transaction(async (tx: any) => {
      const updateData: Record<string, unknown> = {
        finalized: true,
        finalizedAt: new Date(),
        status: "finalized",
        updatedBy: actorId,
      };
      if (input.allowEditsAfterFinalize !== undefined) {
        updateData.allowEditsAfterFinalize = input.allowEditsAfterFinalize;
      }

      const result = await tx.exam.update({
        where: { id: examId },
        data: updateData,
      });

      await tx.examVersion.create({
        data: {
          examId,
          label: input.label ?? "Finalized schedule",
          status: "Finalized",
          snapshot: {
            title: exam.title,
            academicYear: exam.academicYear,
            startDate: exam.startDate,
            endDate: exam.endDate,
            description: exam.description,
            classSectionIds: exam.classSectionIds,
            dates: exam.dates,
            schedules: exam.schedules,
            allowEditsAfterFinalize:
              input.allowEditsAfterFinalize ?? exam.allowEditsAfterFinalize,
          },
          createdBy: actorId,
        },
      });

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "exam_finalized", actorId),
      });

      return result;
    });

    return serializeExam(updated);
  }

  async listVersions(examId: string) {
    const versions = await examVersionRepo.findMany({
      where: { examId },
      orderBy: { createdAt: "desc" },
    });
    return versions;
  }

  async listAuditLogs(examId: string) {
    const logs = await examAuditLogRepo.findMany({
      where: { examId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return logs;
  }

  async markExamCompleted(examId: string, actorId: string) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    const now = new Date();
    const updated = await examPrisma.$transaction(async (tx: any) => {
      const result = await tx.exam.update({
        where: { id: examId },
        data: {
          isCompleted: true,
          completedAt: now,
          completedBy: actorId,
          updatedBy: actorId,
          ...(exam.resultEntryEnabled
            ? {}
            : {
                resultEntryEnabled: true,
                resultEntryEnabledAt: now,
                resultEntryEnabledBy: actorId,
              }),
        },
      });

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "exam_completed", actorId),
      });

      if (!exam.resultEntryEnabled) {
        await tx.examAuditLog.create({
          data: buildAuditEntry(examId, "result_entry_enabled", actorId, {
            source: "completion",
          }),
        });
      }

      return result;
    });

    return serializeExam(updated);
  }

  /**
   * Publish all entered results for an exam. Stamps publishedAt on every row,
   * stamps the exam's resultsPublishedAt + resultsLockedAt, and writes an
   * audit entry. Idempotent — re-publishing only re-stamps the exam and
   * stamps any rows that weren't published yet.
   */
  async publishExamResults(examId: string, actorId: string) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    if (!exam.isCompleted) {
      throw createServiceError(
        "Mark the exam completed before publishing results",
        409
      );
    }
    const now = new Date();
    const result = await examPrisma.$transaction(async (tx: any) => {
      const stampedRows = await tx.examResult.updateMany({
        where: { examId, publishedAt: null },
        data: { publishedAt: now, updatedBy: actorId },
      });
      const updatedExam = await tx.exam.update({
        where: { id: examId },
        data: {
          resultsPublishedAt: now,
          resultsLockedAt: now,
          updatedBy: actorId,
        },
      });
      await tx.examResultAssignment.updateMany({
        where: { examId },
        data: { status: "Published", publishedAt: now, updatedBy: actorId },
      });
      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "results_published", actorId, {
          newlyPublishedRows: stampedRows.count,
        }),
      });
      return { updatedExam, newlyPublishedRows: stampedRows.count };
    });
    if (result.newlyPublishedRows > 0) {
      const publishedRows: any[] = await examResultRepo.findMany({
        where: { examId, publishedAt: now },
        select: { studentId: true },
      });
      notifyStudentsAboutPublishedResults(
        examId,
        exam.title,
        publishedRows.map((row) => row.studentId)
      );
      await this.createExamTimelineEntries(exam, now, result.newlyPublishedRows, actorId);
    }

    return {
      exam: serializeExam(result.updatedExam),
      newlyPublishedRows: result.newlyPublishedRows,
    };
  }

  private async createExamTimelineEntries(
    exam: any,
    publishedAt: Date,
    _count: number,
    actorId: string
  ) {
    const newlyPublished: any[] = await examResultRepo.findMany({
      where: { examId: exam.id, publishedAt },
      select: { studentId: true, marksObtained: true, fullMarks: true, passStatus: true, isAbsent: true },
    });

    if (newlyPublished.length === 0) return;

    const studentIds = [...new Set<string>(newlyPublished.map((r: any) => r.studentId))];

    const profiles: any[] = await examPrisma.studentProfile.findMany({
      where: {
        OR: [
          { id: { in: studentIds } },
          { userId: { in: studentIds } },
        ],
      },
      select: { id: true, userId: true },
    });

    const profileIdByStudentId = new Map<string, string>();
    profiles.forEach((profile: any) => {
      profileIdByStudentId.set(profile.id, profile.id);
      profileIdByStudentId.set(profile.userId, profile.id);
    });
    const studentProfileIds = [
      ...new Set(
        studentIds
          .map((studentId) => profileIdByStudentId.get(studentId))
          .filter(Boolean)
      ),
    ] as string[];

    for (const studentProfileId of studentProfileIds) {
      const studentResults = newlyPublished.filter(
        (result: any) => profileIdByStudentId.get(result.studentId) === studentProfileId
      );
      const hasFail = studentResults.some((r: any) => r.passStatus?.toLowerCase() === "fail");
      const passStatus = hasFail ? "Fail" : "Pass";

      await examPrisma.studentTimelineEntry.create({
        data: {
          schoolId: getCurrentSchoolId(),
          studentId: studentProfileId,
          title: `Exam Results Published: ${exam.title}`,
          description: `${passStatus} – results released for ${exam.academicYear}`,
          entryType: "academic",
          category: "academic",
          priority: "normal",
          occurredAt: publishedAt,
          visibleToGuardian: true,
          isConfidential: false,
          metadata: {
            examId: exam.id,
            examTitle: exam.title,
            academicYear: exam.academicYear,
            passStatus,
          },
          createdBy: actorId,
        },
      });
    }
  }

  async setResultEntryEnabled(
    examId: string,
    input: ResultEntryToggleInput,
    actorId: string
  ) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    const now = new Date();
    const updated = await examPrisma.$transaction(async (tx: any) => {
      const result = await tx.exam.update({
        where: { id: examId },
        data: {
          resultEntryEnabled: input.enabled,
          resultEntryEnabledAt: now,
          resultEntryEnabledBy: actorId,
          updatedBy: actorId,
        },
      });

      await tx.examAuditLog.create({
        data: buildAuditEntry(
          examId,
          input.enabled ? "result_entry_enabled" : "result_entry_disabled",
          actorId
        ),
      });

      return result;
    });

    return serializeExam(updated);
  }

  async listAssignments(examId: string, actor: ActorContext) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    const where: Record<string, unknown> = { examId };
    if (!isResultManager(actor)) {
      where.teacherId = actor.userId;
    }
    const items = await examResultAssignmentRepo.findMany({
      where,
      orderBy: [{ classSectionId: "asc" }, { subjectId: "asc" }],
    });
    return { items, total: items.length };
  }

  /**
   * Cross-exam discovery for a single teacher: every result-entry assignment the
   * caller owns, hydrated with its parent exam summary plus class/subject labels
   * so the PWA can render a list without fetching the whole class/subject
   * catalog. Powers the teacher "Grading" screen.
   */
  async listMyAssignments(actor: ActorContext) {
    const assignments = await examResultAssignmentRepo.findMany({
      where: { teacherId: actor.userId },
      orderBy: [{ createdAt: "desc" }],
    });
    if (assignments.length === 0) {
      return { items: [] };
    }

    const examIds: string[] = [
      ...new Set<string>(assignments.map((a: any) => a.examId)),
    ];
    const classIds: string[] = [
      ...new Set<string>(assignments.map((a: any) => a.classSectionId)),
    ];
    const subjectIds: string[] = [
      ...new Set<string>(assignments.map((a: any) => a.subjectId)),
    ];

    const [exams, classMap, subjectMap] = await Promise.all([
      examRepo.findMany({ where: { id: { in: examIds } } }),
      loadClassLabels(classIds),
      loadSubjectLabels(subjectIds),
    ]);
    const examMap = new Map(exams.map((e: any) => [e.id, serializeExam(e)]));

    const items = assignments.map((assignment: any) => ({
      ...assignment,
      exam: examMap.get(assignment.examId) ?? null,
      subject: subjectMap.get(assignment.subjectId) ?? null,
      classSection: classMap.get(assignment.classSectionId) ?? null,
    }));

    return { items };
  }

  async upsertAssignments(
    examId: string,
    input: UpsertExamAssignmentsInput,
    actorId: string
  ) {
    const exam = await examRepo.findUnique({
      where: { id: examId },
      include: { schedules: true },
    });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    if (!exam.finalized) {
      throw createServiceError(
        "Finalize the exam schedule before sending marks entry to teachers",
        409
      );
    }
    const classSectionSet = new Set(exam.classSectionIds ?? []);
    const subjectMap = new Map<string, Set<string>>();
    (exam.schedules ?? []).forEach((row: any) => {
      if (!row.subjectId) return;
      if (!subjectMap.has(row.classSectionId)) {
        subjectMap.set(row.classSectionId, new Set());
      }
      subjectMap.get(row.classSectionId)?.add(row.subjectId);
    });

    input.assignments.forEach((assignment) => {
      if (!classSectionSet.has(assignment.classSectionId)) {
        throw createServiceError(
          `Assignment references classSectionId outside exam scope: ${assignment.classSectionId}`,
          400
        );
      }
      const allowedSubjects = subjectMap.get(assignment.classSectionId);
      if (allowedSubjects && allowedSubjects.size > 0) {
        if (!allowedSubjects.has(assignment.subjectId)) {
          throw createServiceError(
            `Assignment references subject outside schedule for class: ${assignment.subjectId}`,
            400
          );
        }
      }
    });
    await this.assertTeachingStaff(input.assignments.map((a) => a.teacherId));

    const existing = await examResultAssignmentRepo.findMany({
      where: {
        examId,
        OR: input.assignments.map((assignment) => ({
          classSectionId: assignment.classSectionId,
          subjectId: assignment.subjectId,
        })),
      },
    });
    const existingMap = new Map<string, any>();
    existing.forEach((row: any) => {
      existingMap.set(`${row.classSectionId}-${row.subjectId}`, row);
    });
    const isNewTeacher = (assignment: { classSectionId: string; subjectId: string; teacherId: string }) =>
      existingMap.get(`${assignment.classSectionId}-${assignment.subjectId}`)?.teacherId !==
      assignment.teacherId;
    const reassigned = input.assignments.filter(
      (a) => isNewTeacher(a) && existingMap.has(`${a.classSectionId}-${a.subjectId}`)
    );

    const updated = await examPrisma.$transaction(async (tx: any) => {
      const rows = await Promise.all(
        input.assignments.map((assignment) => {
          const key = `${assignment.classSectionId}-${assignment.subjectId}`;
          const previous = existingMap.get(key);
          const resetStatus =
            previous && previous.teacherId !== assignment.teacherId;

          return tx.examResultAssignment.upsert({
            where: {
              examId_classSectionId_subjectId: {
                examId,
                classSectionId: assignment.classSectionId,
                subjectId: assignment.subjectId,
              },
            },
            create: {
              examId,
              classSectionId: assignment.classSectionId,
              subjectId: assignment.subjectId,
              teacherId: assignment.teacherId,
              canEditSubmitted: assignment.canEditSubmitted ?? false,
              status: "Draft",
              createdBy: actorId,
            },
            update: {
              teacherId: assignment.teacherId,
              canEditSubmitted:
                assignment.canEditSubmitted ?? previous?.canEditSubmitted ?? false,
              updatedBy: actorId,
              ...(resetStatus ? DRAFT_RESET : {}),
            },
          });
        })
      );

      // A reassigned subject goes back to Draft, so any "Mark as Completed"
      // lock on its marks must lift too or the new teacher can't edit.
      if (reassigned.length > 0) {
        await tx.examResult.updateMany({
          where: {
            examId,
            OR: reassigned.map((a) => ({ classSectionId: a.classSectionId, subjectId: a.subjectId })),
            publishedAt: { not: null },
          },
          data: { publishedAt: null, updatedBy: actorId },
        });
      }

      if (!exam.resultEntryEnabled) {
        await tx.exam.update({
          where: { id: examId },
          data: {
            resultEntryEnabled: true,
            resultEntryEnabledAt: new Date(),
            resultEntryEnabledBy: actorId,
            updatedBy: actorId,
          },
        });
      }

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "result_assignments_updated", actorId, {
          count: rows.length,
          reassigned: reassigned.length,
        }),
      });

      return rows;
    });

    notifyAssignmentTeachers(
      exam.title,
      updated.filter((row: any) => isNewTeacher(row)),
      "assigned"
    );

    return { items: updated, total: updated.length };
  }

  private async assertTeachingStaff(teacherIds: string[]) {
    const ids = [...new Set(teacherIds)];
    const users: { id: string; role: string }[] = await examPrisma.user.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, role: true },
    });
    const teaching = new Set<string>(TEACHING_ROLES);
    const valid = new Set(
      users.filter((user) => teaching.has(String(user.role).toLowerCase())).map((user) => user.id)
    );
    const invalid = ids.filter((id) => !valid.has(id));
    if (invalid.length > 0) {
      throw createServiceError(
        "Marks entry can only be sent to active teaching staff",
        400,
        { teacherIds: invalid }
      );
    }
  }

  async updateAssignment(
    examId: string,
    assignmentId: string,
    input: UpdateExamAssignmentInput,
    actorId: string
  ) {
    const assignment = await examResultAssignmentRepo.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment || assignment.examId !== examId) {
      throw createServiceError("Assignment not found", 404);
    }

    const resetStatus = input.teacherId && input.teacherId !== assignment.teacherId;
    const updated = await examPrisma.$transaction(async (tx: any) => {
      const result = await tx.examResultAssignment.update({
        where: { id: assignmentId },
        data: {
          ...(input.teacherId ? { teacherId: input.teacherId } : {}),
          ...(input.canEditSubmitted !== undefined
            ? { canEditSubmitted: input.canEditSubmitted }
            : {}),
          updatedBy: actorId,
          ...(resetStatus ? DRAFT_RESET : {}),
        },
      });

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "result_assignment_updated", actorId, {
          assignmentId,
        }),
      });

      return result;
    });

    return updated;
  }

  async updateAssignmentStatus(
    examId: string,
    assignmentId: string,
    input: AssignmentStatusInput,
    actor: ActorContext
  ) {
    const assignment = await examResultAssignmentRepo.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment || assignment.examId !== examId) {
      throw createServiceError("Assignment not found", 404);
    }

    const manager = isResultManager(actor);
    if (!manager) {
      if (assignment.teacherId !== actor.userId) {
        throw createServiceError("You do not have access to this assignment", 403);
      }
      // Submitting hands the marks to a coordinator; only they can reopen.
      if (assignment.status !== "Draft" || input.status !== "PendingReview") {
        throw createServiceError("These marks are already submitted", 409);
      }
    }

    const now = new Date();
    const updateData: Record<string, unknown> = {
      status: input.status,
      updatedBy: actor.userId,
    };

    if (input.status === "Draft") {
      Object.assign(updateData, DRAFT_RESET);
    }

    if (input.status === "PendingReview") {
      updateData.submittedAt = now;
    }

    if (input.status === "Submitted") {
      updateData.reviewedAt = now;
      updateData.approvedAt = now;
    }

    if (input.status === "Published") {
      updateData.publishedAt = now;
    }

    if (input.status === "Locked") {
      updateData.lockedAt = now;
    }

    const updateResult = await examPrisma.$transaction(async (tx: any) => {
      const result = await tx.examResultAssignment.update({
        where: { id: assignmentId },
        data: updateData,
      });

      let publishedStudentProfileIds: string[] = [];
      if (input.status === "Published") {
        const newlyPublishedRows = await tx.examResult.findMany({
          where: {
            examId,
            classSectionId: assignment.classSectionId,
            subjectId: assignment.subjectId,
            publishedAt: null,
          },
          select: { studentId: true },
        });
        publishedStudentProfileIds = newlyPublishedRows.map((row: any) => row.studentId);
        await tx.examResult.updateMany({
          where: {
            examId,
            classSectionId: assignment.classSectionId,
            subjectId: assignment.subjectId,
            publishedAt: null,
          },
          data: { publishedAt: now },
        });
        await tx.exam.update({
          where: { id: examId },
          data: { resultsPublishedAt: now, updatedBy: actor.userId },
        });
      }

      if (input.status === "Draft") {
        await tx.examResult.updateMany({
          where: {
            examId,
            classSectionId: assignment.classSectionId,
            subjectId: assignment.subjectId,
          },
          data: { publishedAt: null },
        });
      }

      if (input.status === "Locked") {
        await tx.exam.update({
          where: { id: examId },
          data: { resultsLockedAt: now, updatedBy: actor.userId },
        });
      }

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "result_assignment_status_updated", actor.userId, {
          assignmentId,
          status: input.status,
        }),
      });

      return { assignment: result, publishedStudentProfileIds };
    });

    const updated = updateResult.assignment;
    if (input.status === "Published" && updateResult.publishedStudentProfileIds.length > 0) {
      const exam = await examRepo.findUnique({ where: { id: examId }, select: { title: true } });
      notifyStudentsAboutPublishedResults(
        examId,
        exam?.title ?? "Exam",
        updateResult.publishedStudentProfileIds
      );
    }

    if (manager && input.status === "Draft" && assignment.status !== "Draft") {
      const exam = await examRepo.findUnique({ where: { id: examId }, select: { title: true } });
      notifyAssignmentTeachers(exam?.title ?? "Exam", [updated], "returned");
    }

    return updated;
  }

  async upsertResults(
    examId: string,
    input: UpsertExamResultsInput,
    actor: ActorContext
  ) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    if (exam.finalized && !exam.allowEditsAfterFinalize) {
      throw createServiceError("Exam is finalized and locked", 409);
    }
    const canManage = isResultManager(actor);
    if (!exam.resultEntryEnabled && !exam.isCompleted && !canManage) {
      throw createServiceError("Result entry is not enabled for this exam", 409);
    }

    let canonicalLimits = new Map<string, { fullMarks: number | null; passMarks: number | null }>();
    if (exam.retakeOfId) {
      const schoolId = getCurrentSchoolId();
      let root: any = exam;
      const visited = new Set<string>();
      while (root.retakeOfId && !visited.has(root.id)) {
        visited.add(root.id);
        const parent = await examRepo.findFirst({ where: { id: root.retakeOfId, schoolId }, select: { id: true, retakeOfId: true } });
        if (!parent) break;
        root = parent;
      }
      const subjectIds = [...new Set(input.results.map((r) => r.subjectId))];
      const originals: any[] = await examResultRepo.findMany({ where: { examId: root.id, subjectId: { in: subjectIds } }, select: { subjectId: true, fullMarks: true, passMarks: true } });
      for (const row of originals) {
        const limits = canonicalLimits.get(row.subjectId);
        if (limits && (limits.fullMarks !== row.fullMarks || limits.passMarks !== row.passMarks)) {
          throw createServiceError(`Original exam has inconsistent marks limits for subject ${row.subjectId}`, 409);
        }
        canonicalLimits.set(row.subjectId, { fullMarks: row.fullMarks, passMarks: row.passMarks });
      }
      for (const entry of input.results) {
        const limits = canonicalLimits.get(entry.subjectId);
        if (!limits) throw createServiceError(`Could not find original exam marks limits for subject ${entry.subjectId}`, 409);
        if ((entry.fullMarks != null && entry.fullMarks !== limits.fullMarks) || (entry.passMarks != null && entry.passMarks !== limits.passMarks)) {
          throw createServiceError("Full marks and pass marks on a retake must match the original exam", 400);
        }
      }
    }

    const publish = input.publish && canManage;
    const pairs = uniqueResultPairs(input.results);
    if (!canManage) {
      await this.assertOwnsDraftAssignments(examId, pairs, actor.userId);
      const existing = await examResultRepo.findMany({
        where: {
          examId,
          OR: input.results.map((entry) => ({
            studentId: entry.studentId,
            subjectId: entry.subjectId,
          })),
        },
        select: { studentId: true, subjectId: true, publishedAt: true },
      });
      const publishedKeys = new Set(
        existing
          .filter((r: any) => r.publishedAt)
          .map((r: any) => `${r.studentId}-${r.subjectId}`)
      );
      const blocked = input.results.find((entry) =>
        publishedKeys.has(`${entry.studentId}-${entry.subjectId}`)
      );
      if (blocked) {
        throw createServiceError(
          "These results are already published and locked",
          409
        );
      }
    }

    const now = new Date();
    const publishResult = await examPrisma.$transaction(async (tx: any) => {
      const existingResults: any[] = publish
        ? await tx.examResult.findMany({
            where: { examId, OR: pairs },
            select: { studentId: true, subjectId: true, publishedAt: true },
          })
        : [];
      const existingByKey = new Map(
        existingResults.map((row) => [`${row.studentId}|${row.subjectId}`, row])
      );
      const newlyPublishedKeys = new Set(
        input.results
          .filter((entry) => !existingByKey.get(`${entry.studentId}|${entry.subjectId}`)?.publishedAt)
          .map((entry) => `${entry.studentId}|${entry.subjectId}`)
      );
      const rows = await Promise.all(
        input.results.map((entry) =>
          tx.examResult.upsert({
            where: {
              examId_studentId_subjectId: {
                examId,
                studentId: entry.studentId,
                subjectId: entry.subjectId,
              },
            },
            create: {
              examId,
              studentId: entry.studentId,
              classSectionId: entry.classSectionId,
              subjectId: entry.subjectId,
              marksObtained: entry.marksObtained ?? null,
              fullMarks: exam.retakeOfId ? canonicalLimits.get(entry.subjectId)!.fullMarks : entry.fullMarks ?? null,
              passMarks: exam.retakeOfId ? canonicalLimits.get(entry.subjectId)!.passMarks : entry.passMarks ?? null,
              theoryMarks: entry.theoryMarks ?? null,
              practicalMarks: entry.practicalMarks ?? null,
              gradePoint: entry.gradePoint ?? null,
              grade: entry.grade ?? null,
              remarks: entry.remarks ?? null,
              attendanceStatus: entry.attendanceStatus ?? null,
              passStatus: entry.passStatus ?? null,
              isAbsent: entry.isAbsent ?? false,
              publishedAt: publish
                ? existingByKey.get(`${entry.studentId}|${entry.subjectId}`)?.publishedAt ?? now
                : null,
              createdBy: actor.userId,
            },
            update: {
              classSectionId: entry.classSectionId,
              marksObtained: entry.marksObtained ?? null,
              fullMarks: exam.retakeOfId ? canonicalLimits.get(entry.subjectId)!.fullMarks : entry.fullMarks ?? null,
              passMarks: exam.retakeOfId ? canonicalLimits.get(entry.subjectId)!.passMarks : entry.passMarks ?? null,
              theoryMarks: entry.theoryMarks ?? null,
              practicalMarks: entry.practicalMarks ?? null,
              gradePoint: entry.gradePoint ?? null,
              grade: entry.grade ?? null,
              remarks: entry.remarks ?? null,
              attendanceStatus: entry.attendanceStatus ?? null,
              passStatus: entry.passStatus ?? null,
              isAbsent: entry.isAbsent ?? false,
              publishedAt: publish
                ? existingByKey.get(`${entry.studentId}|${entry.subjectId}`)?.publishedAt ?? now
                : null,
              updatedBy: actor.userId,
            },
          })
        )
      );

      // An admin's "Mark as Completed" is the approval of a teacher's entry.
      if (publish) {
        await tx.examResultAssignment.updateMany({
          where: { examId, OR: pairs, status: { in: ["Draft", "PendingReview"] } },
          data: { status: "Submitted", reviewedAt: now, approvedAt: now, updatedBy: actor.userId },
        });
      }

      await tx.examAuditLog.create({
        data: buildAuditEntry(
          examId,
          publish ? "results_published" : "results_saved",
          actor.userId,
          { count: rows.length }
        ),
      });

      return { rows, newlyPublishedKeys };
    });

    const stored = publishResult.rows;
    if (publish && publishResult.newlyPublishedKeys.size > 0) {
      notifyStudentsAboutPublishedResults(
        examId,
        exam.title,
        stored
          .filter((row: any) =>
            publishResult.newlyPublishedKeys.has(`${row.studentId}|${row.subjectId}`)
          )
          .map((row: any) => row.studentId)
      );
    }

    return { results: stored, count: stored.length };
  }

  private async assertOwnsDraftAssignments(
    examId: string,
    pairs: { classSectionId: string; subjectId: string }[],
    teacherId: string
  ) {
    const owned: { classSectionId: string; subjectId: string; status: string }[] =
      await examResultAssignmentRepo.findMany({
        where: { examId, teacherId, OR: pairs },
        select: { classSectionId: true, subjectId: true, status: true },
      });
    const ownedMap = new Map(owned.map((a) => [`${a.classSectionId}|${a.subjectId}`, a.status]));
    pairs.forEach((pair) => {
      const status = ownedMap.get(`${pair.classSectionId}|${pair.subjectId}`);
      if (!status) {
        throw createServiceError("Marks entry for this subject isn't assigned to you", 403);
      }
      if (status !== "Draft") {
        throw createServiceError("These marks are already submitted", 409);
      }
    });
  }

  /**
   * Unlock all published rows for a (class, subject) pair so a teacher can
   * re-edit. Clears publishedAt, returns the assignment to Draft ("send back")
   * and audit-logs who triggered it.
   */
  async unlockResults(
    examId: string,
    input: { classSectionId: string; subjectId: string; reason?: string },
    actor: ActorContext
  ) {
    const exam = await examRepo.findUnique({ where: { id: examId } });
    if (!exam) {
      throw createServiceError("Exam not found", 404);
    }
    if (exam.finalized && !exam.allowEditsAfterFinalize) {
      throw createServiceError("Exam is finalized and locked", 409);
    }

    const now = new Date();
    const result = await examPrisma.$transaction(async (tx: any) => {
      const updated = await tx.examResult.updateMany({
        where: {
          examId,
          classSectionId: input.classSectionId,
          subjectId: input.subjectId,
          publishedAt: { not: null },
        },
        data: { publishedAt: null, updatedBy: actor.userId },
      });

      const assignment = await tx.examResultAssignment.findUnique({
        where: {
          examId_classSectionId_subjectId: {
            examId,
            classSectionId: input.classSectionId,
            subjectId: input.subjectId,
          },
        },
      });
      const reopened =
        assignment && assignment.status !== "Draft"
          ? await tx.examResultAssignment.update({
              where: { id: assignment.id },
              data: { ...DRAFT_RESET, updatedBy: actor.userId },
            })
          : null;

      await tx.examAuditLog.create({
        data: buildAuditEntry(examId, "results_unlocked", actor.userId, {
          classSectionId: input.classSectionId,
          subjectId: input.subjectId,
          count: updated.count,
          reason: input.reason || null,
        }),
      });

      return { count: updated.count, reopened };
    });

    if (result.reopened) {
      notifyAssignmentTeachers(exam.title, [result.reopened], "returned");
    }

    return { unlockedCount: result.count };
  }

  async listResults(examId: string, filters: ExamResultFilters) {
    const where: Record<string, unknown> = { examId };
    if (filters.classSectionId) where.classSectionId = filters.classSectionId;
    if (filters.studentId) where.studentId = filters.studentId;
    if (filters.subjectId) where.subjectId = filters.subjectId;

    let rows = await examResultRepo.findMany({
      where,
      orderBy: [{ classSectionId: "asc" }, { studentId: "asc" }],
    });
    rows = await this.fillRetakeMarksLimits(examId, rows);
    return { items: rows, total: rows.length };
  }

  private async fillRetakeMarksLimits(examId: string, rows: any[]) {
    if (!rows.length) return rows;
    const schoolId = getCurrentSchoolId();
    let exam: any = await examRepo.findFirst({ where: { id: examId, schoolId }, select: { id: true, retakeOfId: true } });
    if (!exam?.retakeOfId) return rows;
    const visited = new Set<string>();
    while (exam.retakeOfId && !visited.has(exam.id)) {
      visited.add(exam.id);
      const parent = await examRepo.findFirst({ where: { id: exam.retakeOfId, schoolId }, select: { id: true, retakeOfId: true } });
      if (!parent) break;
      exam = parent;
    }
    const limits: any[] = await examResultRepo.findMany({
      where: { examId: exam.id, subjectId: { in: [...new Set(rows.map((row) => row.subjectId))] } },
      select: { subjectId: true, fullMarks: true, passMarks: true },
    });
    const bySubject = new Map<string, { fullMarks: number | null; passMarks: number | null }>();
    for (const row of limits) {
      const current = bySubject.get(row.subjectId);
      if (!current || (current.fullMarks == null && row.fullMarks != null)) {
        bySubject.set(row.subjectId, { fullMarks: row.fullMarks, passMarks: row.passMarks });
      }
    }
    return rows.map((row) => {
      const canonical = bySubject.get(row.subjectId);
      return canonical ? {
        ...row,
        fullMarks: row.fullMarks ?? canonical.fullMarks,
        passMarks: row.passMarks ?? canonical.passMarks,
      } : row;
    });
  }

  async listResultsForActor(
    examId: string,
    filters: ExamResultFilters,
    actor: ActorContext
  ) {
    if (!isResultManager(actor)) {
      if (!filters.classSectionId || !filters.subjectId) {
        throw createServiceError("classSectionId and subjectId are required", 400);
      }
      const assignment = await examResultAssignmentRepo.findFirst({
        where: {
          examId,
          teacherId: actor.userId,
          classSectionId: filters.classSectionId,
          subjectId: filters.subjectId,
        },
      });
      if (!assignment) {
        throw createServiceError("Result entry assignment not found", 403);
      }
    }

    const where: Record<string, unknown> = { examId };
    if (filters.classSectionId) where.classSectionId = filters.classSectionId;
    if (filters.studentId) where.studentId = filters.studentId;
    if (filters.subjectId) where.subjectId = filters.subjectId;

    let rows = await examResultRepo.findMany({
      where,
      orderBy: [{ classSectionId: "asc" }, { studentId: "asc" }],
    });
    rows = await this.fillRetakeMarksLimits(examId, rows);
    return { items: rows, total: rows.length };
  }

  async getStudentExams(studentId: string) {
    const studentProfile = await examPrisma.studentProfile.findFirst({
      where: { OR: [{ id: studentId }, { userId: studentId }] },
      select: { id: true, userId: true },
    });
    if (!studentProfile) return { items: [] };

    const results: any[] = await examResultRepo.findMany({
      where: {
        studentId: { in: [...new Set([studentProfile.id, studentProfile.userId])] },
        publishedAt: { not: null },
      },
      orderBy: { createdAt: "desc" },
    });

    if (results.length === 0) return { items: [] };

    const examIds = [...new Set<string>(results.map((r: any) => r.examId))];
    const subjectIds = [...new Set<string>(results.map((r: any) => r.subjectId))];

    const [exams, subjects] = await Promise.all([
      examRepo.findMany({
        where: { id: { in: examIds } },
        orderBy: { startDate: "desc" },
      }),
      examPrisma.subject.findMany({
        where: { id: { in: subjectIds } },
        select: { id: true, name: true, code: true },
      }),
    ]);

    const subjectMap = new Map<string, { name: string; code: string }>(
      subjects.map((s: any) => [s.id, { name: s.name, code: s.code }])
    );

    const items = exams.map((exam: any) => {
      const examResults = results.filter((r: any) => r.examId === exam.id);
      const enrichedResults = examResults.map((r: any) => {
        const subject = subjectMap.get(r.subjectId);
        const hasMarks = r.marksObtained != null || r.theoryMarks != null || r.practicalMarks != null;
        return {
          id: r.id,
          subjectId: r.subjectId,
          subjectName: subject?.name ?? "Unknown",
          subjectCode: subject?.code ?? "",
          marksObtained: r.marksObtained,
          fullMarks: r.fullMarks,
          passMarks: r.passMarks,
          theoryMarks: r.theoryMarks,
          practicalMarks: r.practicalMarks,
          grade: r.grade,
          gradePoint: r.gradePoint,
          passStatus: r.isAbsent ? "Absent" : hasMarks ? r.passStatus : null,
          isAbsent: r.isAbsent,
          remarks: r.remarks,
          attendanceStatus: r.attendanceStatus,
        };
      });

      const scored = enrichedResults.filter(
        (r: any) => !r.isAbsent && r.marksObtained != null && r.fullMarks != null
      );
      const totalObtained = scored.reduce((sum: number, r: any) => sum + (r.marksObtained ?? 0), 0);
      const totalFull = scored.reduce((sum: number, r: any) => sum + (r.fullMarks ?? 0), 0);
      const percentage = totalFull > 0 ? Math.round((totalObtained / totalFull) * 100 * 10) / 10 : null;
      const hasFail = enrichedResults.some((r: any) => r.passStatus?.toLowerCase() === "fail");
      const hasAbsent = enrichedResults.some((r: any) => r.isAbsent);
      const hasIncomplete = enrichedResults.some((r: any) => !r.isAbsent && r.marksObtained == null && r.theoryMarks == null && r.practicalMarks == null);

      return {
        exam: {
          id: exam.id,
          title: exam.title,
          retakeOfId: exam.retakeOfId ?? null,
          retakeRound: exam.retakeRound ?? 0,
          academicYear: exam.academicYear,
          startDate: exam.startDate,
          endDate: exam.endDate,
          resultsPublishedAt: exam.resultsPublishedAt,
        },
        results: enrichedResults,
        summary: {
          totalMarksObtained: totalObtained,
          totalFullMarks: totalFull,
          percentage,
          passStatus: hasAbsent ? "Absent" : hasFail ? "Fail" : hasIncomplete ? "Incomplete" : "Pass",
        },
      };
    });

    return { items };
  }
}

export const examService = new ExamService();
