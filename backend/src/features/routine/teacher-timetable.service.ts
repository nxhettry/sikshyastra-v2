import prisma from "../../lib/prisma";
import { toMinutes } from "../../lib/time-overlap";
import { routineRepository, TeacherRoutinePeriod } from "./routine.repo";

const classModel = (prisma as unknown as { class: any }).class;
const userModel = (prisma as unknown as { user: any }).user;

const DAY_ORDER = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export interface TeacherTimetablePeriod {
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  roomNumber?: string;
  isBreak: boolean;
  breakType?: string;
}

export interface TeacherTimetableDay {
  day: string;
  periods: TeacherTimetablePeriod[];
}

export interface TeacherTimetable {
  teacherId: string;
  teacherName: string;
  days: TeacherTimetableDay[];
  generatedAt: string;
}

type ClassLabel = { name: string; grade: string };

const isActiveToday = (period: TeacherRoutinePeriod): boolean => {
  const now = new Date();
  const from = new Date(period.routine.effectiveFrom);
  if (now < from) return false;
  if (period.routine.effectiveUntil && now > new Date(period.routine.effectiveUntil)) {
    return false;
  }
  return true;
};

const buildClassMap = async (classIds: string[]): Promise<Map<string, ClassLabel>> => {
  if (classIds.length === 0) return new Map();
  const classes: { id: string; name: string; grade: string }[] = await classModel.findMany({
    where: { id: { in: classIds } },
    select: { id: true, name: true, grade: true },
  });
  return new Map(classes.map((row) => [row.id, { name: row.name, grade: row.grade }]));
};

/**
 * A teacher's consolidated weekly timetable, derived entirely from the class
 * routine grid. `activeOnly` keeps just the routines effective today (used by
 * the teacher's "today" view); the printable views want every active routine.
 */
export const buildTeacherTimetable = async (
  teacherId: string,
  options: { activeOnly?: boolean } = {}
): Promise<TeacherTimetable> => {
  const [periods, teacher] = await Promise.all([
    routineRepository.findTeacherPeriods(teacherId),
    userModel.findUnique({ where: { id: teacherId }, select: { fullname: true } }),
  ]);

  const scoped = options.activeOnly ? periods.filter(isActiveToday) : periods;

  const classIds = Array.from(new Set(scoped.map((period) => period.routine.classId)));
  const sectionIds = Array.from(
    new Set(
      scoped
        .map((period) => period.routine.sectionId)
        .filter((id): id is string => Boolean(id))
    )
  );
  const classMap = await buildClassMap([...classIds, ...sectionIds]);

  const dayMap = new Map<string, TeacherTimetablePeriod[]>();

  for (const period of scoped) {
    const day = period.dayOfWeek.toLowerCase();
    const classLabel = classMap.get(period.routine.classId);
    const sectionLabel = period.routine.sectionId
      ? classMap.get(period.routine.sectionId)
      : undefined;

    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push({
      startTime: period.slot.startTime,
      endTime: period.slot.endTime,
      subjectId: period.subjectId ?? "",
      subjectName: period.subject?.name ?? "",
      subjectCode: period.subject?.code ?? "",
      classId: period.routine.classId,
      className: classLabel?.name ?? classLabel?.grade ?? "Unknown class",
      sectionId: period.routine.sectionId ?? undefined,
      sectionName: sectionLabel?.name,
      roomNumber: period.roomNumber ?? undefined,
      isBreak: period.slot.isBreak,
      breakType: period.slot.breakType ?? undefined,
    });
  }

  const days: TeacherTimetableDay[] = [];
  for (const dayKey of DAY_ORDER) {
    const dayPeriods = dayMap.get(dayKey);
    if (!dayPeriods || dayPeriods.length === 0) continue;
    days.push({
      day: dayKey,
      periods: dayPeriods.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)),
    });
  }

  return {
    teacherId,
    teacherName: teacher?.fullname ?? "",
    days,
    generatedAt: new Date().toISOString(),
  };
};

/**
 * The same derived timetable reshaped into the legacy `Schedule` payload that
 * `useTodaySchedule` and `useTeacherTeachingOptions` already consume, so those
 * surfaces keep working once per-teacher schedules are no longer authored by
 * hand. One synthetic schedule per teacher; only routines effective today are
 * included so "today's classes" stays accurate.
 */
export const buildLegacyTeacherSchedule = async (teacherId: string) => {
  const timetable = await buildTeacherTimetable(teacherId, { activeOnly: true });

  const weeklySchedule = timetable.days.map((day) => ({
    day: day.day,
    periods: day.periods.map((period) => ({
      startTime: period.startTime,
      endTime: period.endTime,
      classId: {
        _id: period.classId,
        name: period.className,
        grade: period.className,
      },
      subjectId: { _id: period.subjectId, name: period.subjectName },
      sectionId: period.sectionId
        ? { _id: period.sectionId, name: period.sectionName ?? "" }
        : undefined,
      roomNumber: period.roomNumber,
      isBreak: period.isBreak,
      breakType: period.breakType,
    })),
  }));

  return {
    _id: `routine:${teacherId}`,
    id: `routine:${teacherId}`,
    teacherId,
    academicYear: "",
    semester: "",
    weeklySchedule,
    // Wide-open window so the client's "effective today" gate always passes;
    // the periods themselves are already scoped to routines effective today.
    effectiveFrom: new Date(0).toISOString(),
    effectiveUntil: null,
    isActive: true,
    notes: "",
    totalHoursPerWeek: 0,
  };
};
