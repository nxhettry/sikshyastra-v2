import { routineRepository, RoutineTarget } from "../routine/routine.repo";
import { ViewerClassScope, scopeAllowsClass } from "../../lib/viewer-class-scope";
import { HOLIDAY_SUBJECT_ID } from "./exam.dto";
import { examRepo } from "./exam.repo";
import { formatClassLabel, loadClassLabels, loadSubjectLabels } from "./exam-labels";

const MAX_ROUTINE_EXAMS = 20;

type ScheduleRow = {
  classSectionId: string;
  examDate: string;
  subjectId: string | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
};

type ServiceError = Error & { statusCode?: number };

const forbidden = (message: string): ServiceError =>
  Object.assign(new Error(message), { statusCode: 403 });

const notFound = (message: string): ServiceError =>
  Object.assign(new Error(message), { statusCode: 404 });

const isSubjectCell = (subjectId: string | null): subjectId is string =>
  !!subjectId && subjectId !== HOLIDAY_SUBJECT_ID;

const uniquePairs = (rows: ScheduleRow[]) => {
  const seen = new Map<string, { classSectionId: string; subjectId: string }>();
  rows.forEach((row) => {
    if (!isSubjectCell(row.subjectId)) return;
    seen.set(`${row.classSectionId}|${row.subjectId}`, {
      classSectionId: row.classSectionId,
      subjectId: row.subjectId,
    });
  });
  return [...seen.values()];
};

const targetKey = (target: RoutineTarget, subjectId: string) =>
  `${target.classId}|${target.sectionId ?? ""}|${subjectId}`;

class ExamRoutineService {
  /**
   * Finalized exam timetables the viewer may see, newest first. Staff pass a
   * classSectionId to narrow to one class; students/parents are limited to
   * their own classes by `scope`.
   */
  async listExamRoutines(scope: ViewerClassScope, classSectionId?: string) {
    if (classSectionId && !scopeAllowsClass(scope, classSectionId)) {
      throw forbidden("You can only view exam routines for your own class");
    }
    const visibleClassIds = classSectionId
      ? await this.withParentClass(classSectionId)
      : scope.all
        ? null
        : [...scope.classIds];
    if (visibleClassIds && visibleClassIds.length === 0) return { items: [] };

    const exams: any[] = await examRepo.findMany({
      where: {
        finalized: true,
        status: { not: "archived" },
        ...(visibleClassIds ? { classSectionIds: { hasSome: visibleClassIds } } : {}),
      },
      include: { schedules: true },
      orderBy: { startDate: "desc" },
      take: MAX_ROUTINE_EXAMS,
    });

    const visible = visibleClassIds ? new Set(visibleClassIds) : null;
    const rowsByExam = new Map<string, ScheduleRow[]>(
      exams.map((exam) => [
        exam.id,
        (exam.schedules as ScheduleRow[]).filter(
          (row) => !visible || visible.has(row.classSectionId)
        ),
      ])
    );

    const allRows = [...rowsByExam.values()].flat();
    const [classes, subjects] = await Promise.all([
      loadClassLabels([...new Set(allRows.map((row) => row.classSectionId))]),
      loadSubjectLabels([...new Set(allRows.map((row) => row.subjectId).filter(isSubjectCell))]),
    ]);

    const items = exams
      .map((exam) => {
        const byClass = new Map<string, ScheduleRow[]>();
        rowsByExam.get(exam.id)!.forEach((row) => {
          if (!byClass.has(row.classSectionId)) byClass.set(row.classSectionId, []);
          byClass.get(row.classSectionId)!.push(row);
        });

        return {
          exam: {
            id: exam.id,
            title: exam.title,
            examType: exam.examType,
            academicYear: exam.academicYear,
            startDate: exam.startDate,
            endDate: exam.endDate,
          },
          classes: [...byClass.entries()].map(([id, rows]) => ({
            classSectionId: id,
            classLabel: formatClassLabel(classes.get(id)),
            rows: rows
              .sort((a, b) => a.examDate.localeCompare(b.examDate))
              .map((row) => {
                const subject = isSubjectCell(row.subjectId) ? subjects.get(row.subjectId) : undefined;
                return {
                  examDate: row.examDate,
                  isHoliday: !isSubjectCell(row.subjectId),
                  subjectId: subject?.id ?? null,
                  subjectName: subject?.name ?? null,
                  subjectCode: subject?.code ?? null,
                  startTime: row.startTime,
                  endTime: row.endTime,
                  room: row.room,
                };
              }),
          })),
        };
      })
      .filter((item) => item.classes.length > 0);

    return { items };
  }

  // An exam scheduled on the parent class applies to each of its sections.
  private async withParentClass(classSectionId: string) {
    const target = (await routineRepository.resolveTargets([classSectionId])).get(classSectionId);
    return target?.sectionId ? [classSectionId, target.classId] : [classSectionId];
  }

  /**
   * For every scheduled (class, subject) pair, the teachers who teach that
   * subject in the class routine — section-specific periods first, then
   * class-wide, each ordered by how many periods they take.
   */
  async listAssignmentSuggestions(examId: string) {
    const exam: any = await examRepo.findUnique({
      where: { id: examId },
      include: { schedules: true },
    });
    if (!exam) throw notFound("Exam not found");

    const pairs = uniquePairs(exam.schedules as ScheduleRow[]);
    const targets = await routineRepository.resolveTargets([
      ...new Set(pairs.map((pair) => pair.classSectionId)),
    ]);
    const periods = await routineRepository.findActiveTeacherPeriodsForClasses([
      ...new Set([...targets.values()].map((target) => target.classId)),
    ]);

    const teacherCounts = new Map<string, Map<string, number>>();
    periods.forEach((period) => {
      const key = targetKey(period.routine, period.subjectId);
      const counts = teacherCounts.get(key) ?? new Map<string, number>();
      counts.set(period.teacherId, (counts.get(period.teacherId) ?? 0) + 1);
      teacherCounts.set(key, counts);
    });

    const ranked = (key: string) =>
      [...(teacherCounts.get(key)?.entries() ?? [])]
        .sort((a, b) => b[1] - a[1])
        .map(([teacherId]) => teacherId);

    const items = pairs.map((pair) => {
      const target = targets.get(pair.classSectionId) ?? {
        classId: pair.classSectionId,
        sectionId: null,
      };
      const sectionTeachers = target.sectionId ? ranked(targetKey(target, pair.subjectId)) : [];
      const classTeachers = ranked(targetKey({ classId: target.classId, sectionId: null }, pair.subjectId));
      return {
        ...pair,
        teacherIds: [...new Set([...sectionTeachers, ...classTeachers])],
      };
    });

    return { items };
  }
}

export const examRoutineService = new ExamRoutineService();
