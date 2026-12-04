import { Prisma } from "@prisma/client";
import {
  CreateScheduleDto,
  DayScheduleDto,
  ListScheduleQueryDto,
  scheduleIdParamSchema,
  UpdateScheduleDto,
} from "./schedule.dto";
import {
  ClassLite,
  ScheduleRecord,
  scheduleRepository,
  SubjectLite,
} from "./schedule.repo";
import { scheduleCache } from "./schedule.cache";
import { toMinutes, timePeriodsOverlap } from "../../lib/time-overlap";
import { routineRepository } from "../routine/routine.repo";
import { buildLegacyTeacherSchedule } from "../routine/teacher-timetable.service";

export interface ClassPeriod {
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  roomNumber?: string;
  isBreak: boolean;
  breakType?: string;
}

export interface ClassDay {
  day: string;
  periods: ClassPeriod[];
}

export interface ClassTimetable {
  classId: string;
  sectionId?: string;
  days: ClassDay[];
  cachedAt: string;
}

export interface ScheduleFilters {
  teacherId?: string;
  academicYear?: string;
  semester?: string;
  isActive?: boolean;
}

export interface ScheduleConflict {
  type: "teacher_overlap" | "class_overlap";
  day: string;
  message: string;
  periodA: { startTime: string; endTime: string; classId: string; subjectId: string };
  periodB: { startTime: string; endTime: string; classId: string; subjectId: string };
  otherTeacherId?: string;
  otherTeacherName?: string;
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

const dateRangesOverlap = (
  start1: Date,
  end1: Date | null,
  start2: Date,
  end2: Date | null
) => {
  const aStart = start1.getTime();
  const aEnd = end1 ? end1.getTime() : Number.POSITIVE_INFINITY;
  const bStart = start2.getTime();
  const bEnd = end2 ? end2.getTime() : Number.POSITIVE_INFINITY;

  return aStart <= bEnd && bStart <= aEnd;
};

const parseDateString = (dateString: string, fieldName: string) => {
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    throw createServiceError(`Invalid ${fieldName} date format`, 400);
  }

  return parsed;
};

const parseOptionalDateString = (dateString?: string) => {
  if (dateString === undefined) {
    return undefined;
  }

  if (dateString.trim() === "") {
    return null;
  }

  return parseDateString(dateString, "effectiveUntil");
};

const parseWeeklySchedule = (value: Prisma.JsonValue): DayScheduleDto[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value as unknown as DayScheduleDto[];
};

const normalizeWeeklySchedule = (weeklySchedule: DayScheduleDto[]): DayScheduleDto[] => {
  return weeklySchedule.map((day) => ({
    day: day.day,
    isActive: day.isActive ?? true,
    periods: day.periods.map((period) => ({
      ...period,
      classId: period.classId.trim(),
      subjectId: period.subjectId.trim(),
      sectionId:
        period.sectionId && period.sectionId.trim() !== ""
          ? period.sectionId.trim()
          : undefined,
      roomNumber:
        period.roomNumber && period.roomNumber.trim() !== ""
          ? period.roomNumber.trim()
          : undefined,
    })),
  }));
};

const calculateTotalHours = (weeklySchedule: DayScheduleDto[]) => {
  let totalMinutes = 0;

  for (const day of weeklySchedule) {
    for (const period of day.periods) {
      if (period.isBreak) {
        continue;
      }

      totalMinutes += toMinutes(period.endTime) - toMinutes(period.startTime);
    }
  }

  return Math.round((totalMinutes / 60) * 100) / 100;
};

const toSubjectMap = (subjects: SubjectLite[]) => {
  return new Map(subjects.map((subject) => [subject.id, subject]));
};

const toClassMap = (classes: ClassLite[]) => {
  return new Map(classes.map((classRecord) => [classRecord.id, classRecord]));
};

const withHydratedReferences = (
  weeklySchedule: DayScheduleDto[],
  subjectMap: Map<string, SubjectLite>,
  classMap: Map<string, ClassLite>
): DayScheduleDto[] => {
  return weeklySchedule.map((day) => ({
    ...day,
    periods: day.periods.map((period) => {
      const subject = subjectMap.get(period.subjectId);
      const classRecord = classMap.get(period.classId);
      const sectionRecord = period.sectionId
        ? classMap.get(period.sectionId)
        : undefined;

      return {
        ...period,
        ...(subject
          ? {
              subjectId: {
                _id: subject.id,
                name: subject.name,
                code: subject.code,
              } as unknown as string,
            }
          : {}),
        ...(classRecord
          ? {
              classId: {
                _id: classRecord.id,
                name: classRecord.name,
                grade: classRecord.grade,
              } as unknown as string,
            }
          : {}),
        ...(sectionRecord
          ? {
              sectionId: {
                _id: sectionRecord.id,
                name: sectionRecord.name,
                grade: sectionRecord.grade,
              } as unknown as string,
            }
          : {}),
      };
    }),
  }));
};

const extractUniqueSubjectIds = (weeklySchedule: DayScheduleDto[]) => {
  const ids = new Set<string>();

  for (const day of weeklySchedule) {
    for (const period of day.periods) {
      if (period.subjectId && period.subjectId.trim() !== "") {
        ids.add(period.subjectId.trim());
      }
    }
  }

  return Array.from(ids);
};

const extractUniqueClassIds = (weeklySchedule: DayScheduleDto[]) => {
  const ids = new Set<string>();

  for (const day of weeklySchedule) {
    for (const period of day.periods) {
      if (period.classId && period.classId.trim() !== "") {
        ids.add(period.classId.trim());
      }
      if (period.sectionId && period.sectionId.trim() !== "") {
        ids.add(period.sectionId.trim());
      }
    }
  }

  return Array.from(ids);
};

const validateEffectiveDateWindow = (effectiveFrom: Date, effectiveUntil: Date | null) => {
  if (effectiveUntil && effectiveUntil <= effectiveFrom) {
    throw createServiceError(
      "Effective until date must be after effective from date",
      400
    );
  }
};

const toLegacySchedule = (
  schedule: ScheduleRecord,
  subjectMap: Map<string, SubjectLite>,
  classMap: Map<string, ClassLite>
) => {
  const weeklySchedule = parseWeeklySchedule(schedule.weeklySchedule);

  return {
    _id: schedule.id,
    id: schedule.id,
    teacherId: schedule.teacher
      ? {
          _id: schedule.teacher.id,
          fullname: schedule.teacher.fullname,
          email: schedule.teacher.email || "",
        }
      : schedule.teacherId,
    academicYear: schedule.academicYear || "",
    semester: schedule.semester || "",
    weeklySchedule: withHydratedReferences(weeklySchedule, subjectMap, classMap),
    assignedBy: schedule.assignedBy,
    effectiveFrom: schedule.effectiveFrom,
    effectiveUntil: schedule.effectiveUntil,
    isActive: schedule.isActive,
    notes: schedule.notes || "",
    totalHoursPerWeek: schedule.totalHoursPerWeek ?? 0,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,
  };
};

class ScheduleService {
  private assertValidScheduleId(scheduleId: string) {
    const valid = scheduleIdParamSchema.safeParse(scheduleId);
    if (!valid.success) {
      throw createServiceError("Invalid schedule ID format", 400);
    }
  }

  private collectTeacherSelfConflicts(weeklySchedule: DayScheduleDto[]): ScheduleConflict[] {
    const conflicts: ScheduleConflict[] = [];

    for (const day of weeklySchedule) {
      const periods = day.periods;

      for (let i = 0; i < periods.length; i += 1) {
        for (let j = i + 1; j < periods.length; j += 1) {
          if (
            timePeriodsOverlap(
              periods[i].startTime,
              periods[i].endTime,
              periods[j].startTime,
              periods[j].endTime
            )
          ) {
            conflicts.push({
              type: "teacher_overlap",
              day: day.day,
              message: `Overlapping periods on ${day.day}: ${periods[i].startTime}-${periods[i].endTime} overlaps with ${periods[j].startTime}-${periods[j].endTime}`,
              periodA: periods[i],
              periodB: periods[j],
            });
          }
        }
      }
    }

    return conflicts;
  }

  private validateDuplicateEntries(weeklySchedule: DayScheduleDto[]) {
    for (const day of weeklySchedule) {
      const periods = day.periods;

      for (let i = 0; i < periods.length; i += 1) {
        for (let j = i + 1; j < periods.length; j += 1) {
          const period1 = periods[i];
          const period2 = periods[j];

          if (
            period1.startTime === period2.startTime &&
            period1.endTime === period2.endTime &&
            period1.classId === period2.classId &&
            period1.subjectId === period2.subjectId
          ) {
            throw createServiceError(
              `Duplicate entry detected on ${day.day}: Period from ${period1.startTime} to ${period1.endTime} for class "${period1.classId}" and subject "${period1.subjectId}" already exists`,
              409
            );
          }
        }
      }
    }
  }

  private async collectClassConflicts(
    weeklySchedule: DayScheduleDto[],
    excludeScheduleId?: string
  ): Promise<ScheduleConflict[]> {
    const conflicts: ScheduleConflict[] = [];
    const activeSchedules = await scheduleRepository.findAllActiveSchedules(excludeScheduleId);

    for (const newDay of weeklySchedule) {
      for (const newPeriod of newDay.periods) {
        if (!newPeriod.classId) {
          continue;
        }

        for (const existingSchedule of activeSchedules) {
          const existingWeekly = parseWeeklySchedule(existingSchedule.weeklySchedule);
          const existingDay = existingWeekly.find((day) => day.day === newDay.day);

          if (!existingDay) {
            continue;
          }

          for (const existingPeriod of existingDay.periods) {
            if (
              existingPeriod.classId === newPeriod.classId &&
              timePeriodsOverlap(
                newPeriod.startTime,
                newPeriod.endTime,
                existingPeriod.startTime,
                existingPeriod.endTime
              )
            ) {
              conflicts.push({
                type: "class_overlap",
                day: newDay.day,
                message: `Class already has a period scheduled on ${newDay.day} from ${existingPeriod.startTime} to ${existingPeriod.endTime} (taught by ${existingSchedule.teacher?.fullname ?? "another teacher"})`,
                periodA: newPeriod,
                periodB: existingPeriod,
                otherTeacherId: existingSchedule.teacherId,
                otherTeacherName: existingSchedule.teacher?.fullname,
              });
            }
          }
        }
      }
    }

    return conflicts;
  }

  private async validateSubjectReferences(weeklySchedule: DayScheduleDto[]) {
    const subjectIds = extractUniqueSubjectIds(weeklySchedule);
    if (subjectIds.length === 0) {
      return toSubjectMap([]);
    }

    const subjects = await scheduleRepository.findSubjectsByIds(subjectIds);
    const subjectMap = toSubjectMap(subjects);

    if (subjectMap.size !== subjectIds.length) {
      throw createServiceError("One or more subjects were not found", 404);
    }

    return subjectMap;
  }

  private async resolveClassMap(weeklySchedule: DayScheduleDto[]) {
    const classIds = extractUniqueClassIds(weeklySchedule);
    if (classIds.length === 0) {
      return toClassMap([]);
    }

    const classes = await scheduleRepository.findClassesByIds(classIds);
    return toClassMap(classes);
  }

  private async ensureTeacherExists(teacherId: string) {
    const teacher = await scheduleRepository.findUserById(teacherId);

    if (!teacher) {
      throw createServiceError("Teacher not found", 404);
    }

    return teacher;
  }

  private static readonly DAY_ORDER = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  /**
   * Class-owned routines are the source of truth once a class has been
   * backfilled (see backend/scripts/backfill-class-routine.ts) — this reads
   * RoutinePeriod/RoutineSlot directly instead of scanning every teacher's
   * Schedule JSON. Returns an empty `days` array (never throws) when the
   * class has no routine data yet, so the caller can fall back cleanly.
   */
  private async buildClassTimetableFromRoutines(
    classId: string,
    sectionId?: string
  ): Promise<ClassTimetable> {
    const routines = await routineRepository.findActiveRoutinesForClass(classId, sectionId);

    const dayMap = new Map<string, ClassPeriod[]>();

    for (const routine of routines) {
      const slotsById = new Map(routine.slots.map((slot) => [slot.id, slot]));

      for (const period of routine.periods) {
        const slot = slotsById.get(period.slotId);
        if (!slot) continue;

        const day = period.dayOfWeek.toLowerCase();
        if (!dayMap.has(day)) dayMap.set(day, []);
        dayMap.get(day)!.push({
          startTime: slot.startTime,
          endTime: slot.endTime,
          subjectId: period.subjectId ?? "",
          subjectName: period.subject?.name ?? "Unknown",
          subjectCode: period.subject?.code ?? "",
          teacherId: period.teacherId ?? "",
          teacherName: period.teacher?.fullname ?? "",
          roomNumber: period.roomNumber ?? undefined,
          isBreak: slot.isBreak,
          breakType: slot.breakType ?? undefined,
        });
      }
    }

    const days: ClassDay[] = [];
    for (const dayKey of ScheduleService.DAY_ORDER) {
      const periods = dayMap.get(dayKey);
      if (!periods || periods.length === 0) continue;

      days.push({
        day: dayKey,
        periods: periods.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)),
      });
    }

    return { classId, sectionId, days, cachedAt: new Date().toISOString() };
  }

  /** The original Schedule-JSON-scanning implementation — kept as the fallback for a class not yet backfilled into ClassRoutine. */
  private async buildClassTimetableFromLegacySchedules(
    classId: string,
    sectionId?: string
  ): Promise<ClassTimetable> {
    // Single DB query — no N+1
    const allSchedules = await scheduleRepository.findAllActiveSchedules();

    type RawPeriod = {
      startTime: string;
      endTime: string;
      classId: string;
      sectionId?: string;
      subjectId: string;
      roomNumber?: string;
      isBreak?: boolean;
      breakType?: string;
    };

    const subjectIds = new Set<string>();
    const dayMap = new Map<string, (RawPeriod & { teacherId: string; teacherName: string })[]>();

    for (const schedule of allSchedules) {
      const weekly = parseWeeklySchedule(schedule.weeklySchedule) as unknown as Array<{
        day: string;
        isActive?: boolean;
        periods: RawPeriod[];
      }>;

      const teacherId = schedule.teacherId;
      const teacherName = schedule.teacher?.fullname ?? "";

      for (const dayEntry of weekly) {
        if (dayEntry.isActive === false) continue;

        for (const period of dayEntry.periods) {
          if (period.classId !== classId) continue;
          // If a sectionId filter is given, exclude periods explicitly assigned to a different section
          if (sectionId && period.sectionId && period.sectionId !== sectionId) continue;

          if (period.subjectId) subjectIds.add(period.subjectId);

          const day = dayEntry.day.toLowerCase();
          if (!dayMap.has(day)) dayMap.set(day, []);
          dayMap.get(day)!.push({ ...period, teacherId, teacherName });
        }
      }
    }

    // Single batch fetch for all subjects referenced
    const subjects = await scheduleRepository.findSubjectsByIds(Array.from(subjectIds));
    const subjectMap = new Map(subjects.map((s) => [s.id, { name: s.name, code: s.code }]));

    const days: ClassDay[] = [];
    for (const dayKey of ScheduleService.DAY_ORDER) {
      const periods = dayMap.get(dayKey);
      if (!periods || periods.length === 0) continue;

      days.push({
        day: dayKey,
        periods: periods
          .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
          .map((p) => ({
            startTime: p.startTime,
            endTime: p.endTime,
            subjectId: p.subjectId,
            subjectName: subjectMap.get(p.subjectId)?.name ?? "Unknown",
            subjectCode: subjectMap.get(p.subjectId)?.code ?? "",
            teacherId: p.teacherId,
            teacherName: p.teacherName,
            roomNumber: p.roomNumber,
            isBreak: p.isBreak ?? false,
            breakType: p.breakType,
          })),
      });
    }

    return { classId, sectionId, days, cachedAt: new Date().toISOString() };
  }

  async getClassTimetable(classRowId: string, explicitSectionId?: string): Promise<ClassTimetable> {
    let classId = classRowId;
    let sectionId = explicitSectionId;
    if (!sectionId) {
      const target = (await routineRepository.resolveTargets([classRowId])).get(classRowId);
      classId = target?.classId ?? classRowId;
      sectionId = target?.sectionId ?? undefined;
    }

    const cacheKey = sectionId ? `class:${classId}:${sectionId}` : `class:${classId}`;

    const cached = scheduleCache.get<ClassTimetable>(cacheKey);
    if (cached) return cached;

    // Routines are the source of truth once this class has been backfilled
    // (non-empty days); otherwise fall back to the original Schedule-JSON
    // scan so nothing breaks for a class that hasn't been migrated yet.
    const fromRoutines = await this.buildClassTimetableFromRoutines(classId, sectionId);
    const result =
      fromRoutines.days.length > 0
        ? fromRoutines
        : await this.buildClassTimetableFromLegacySchedules(classId, sectionId);

    scheduleCache.set(cacheKey, result);
    return result;
  }

  async createSchedule(data: CreateScheduleDto, assignedBy: string) {
    await this.ensureTeacherExists(data.teacherId);

    const effectiveFrom = parseDateString(data.effectiveFrom, "effectiveFrom");
    const effectiveUntil = parseOptionalDateString(data.effectiveUntil) ?? null;

    validateEffectiveDateWindow(effectiveFrom, effectiveUntil);

    const normalizedWeeklySchedule = normalizeWeeklySchedule(data.weeklySchedule);

    this.validateDuplicateEntries(normalizedWeeklySchedule);

    const conflicts: ScheduleConflict[] = [
      ...this.collectTeacherSelfConflicts(normalizedWeeklySchedule),
      ...(await this.collectClassConflicts(normalizedWeeklySchedule)),
    ];

    if (conflicts.length > 0 && !data.acknowledgeConflicts) {
      throw createServiceError(
        "Scheduling conflicts detected. Review and confirm to proceed.",
        409,
        { conflicts }
      );
    }

    const existingActiveSchedules = await scheduleRepository.findActiveByTeacher(data.teacherId);

    for (const existing of existingActiveSchedules) {
      if (
        dateRangesOverlap(
          existing.effectiveFrom,
          existing.effectiveUntil,
          effectiveFrom,
          effectiveUntil
        )
      ) {
        throw createServiceError(
          "An active schedule already exists for this teacher in the given time period",
          409
        );
      }
    }

    const subjectMap = await this.validateSubjectReferences(normalizedWeeklySchedule);

    const created = await scheduleRepository.create({
      teacherId: data.teacherId,
      academicYear: data.academicYear?.trim() || null,
      semester: data.semester?.trim() || null,
      weeklySchedule: normalizedWeeklySchedule as unknown as Prisma.InputJsonValue,
      assignedBy,
      effectiveFrom,
      effectiveUntil,
      isActive: data.isActive ?? true,
      notes: data.notes?.trim() || null,
      totalHoursPerWeek: calculateTotalHours(normalizedWeeklySchedule),
    });

    scheduleCache.clear();

    const classMap = await this.resolveClassMap(normalizedWeeklySchedule);

    return toLegacySchedule(created, subjectMap, classMap);
  }

  async getSchedules(filters: ScheduleFilters) {
    // Per-teacher schedules are no longer authored by hand — they are derived
    // from the class routine grid. A teacher-scoped query therefore returns the
    // synthetic timetable built from routines, not stale Schedule rows.
    if (filters.teacherId) {
      const legacy = await buildLegacyTeacherSchedule(filters.teacherId);
      const hasPeriods = legacy.weeklySchedule.some((day) => day.periods.length > 0);
      return {
        schedules: hasPeriods ? [legacy] : [],
        total: hasPeriods ? 1 : 0,
        filters: {
          teacherId: filters.teacherId,
          academicYear: filters.academicYear,
          semester: filters.semester,
          isActive: filters.isActive ?? true,
        },
      };
    }

    const where: Record<string, unknown> = {};

    if (filters.teacherId) {
      where.teacherId = filters.teacherId;
    }

    if (filters.academicYear) {
      where.academicYear = filters.academicYear;
    }

    if (filters.semester) {
      where.semester = filters.semester;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    } else {
      where.isActive = true;
    }

    const schedules = await scheduleRepository.findMany(where);

    const subjectIds = new Set<string>();
    const classIds = new Set<string>();
    for (const schedule of schedules) {
      const weeklySchedule = parseWeeklySchedule(schedule.weeklySchedule);
      for (const id of extractUniqueSubjectIds(weeklySchedule)) {
        subjectIds.add(id);
      }
      for (const id of extractUniqueClassIds(weeklySchedule)) {
        classIds.add(id);
      }
    }

    const [subjects, classes] = await Promise.all([
      scheduleRepository.findSubjectsByIds(Array.from(subjectIds)),
      scheduleRepository.findClassesByIds(Array.from(classIds)),
    ]);
    const subjectMap = toSubjectMap(subjects);
    const classMap = toClassMap(classes);

    return {
      schedules: schedules.map((schedule: ScheduleRecord) =>
        toLegacySchedule(schedule, subjectMap, classMap)
      ),
      total: schedules.length,
      filters: {
        teacherId: filters.teacherId,
        academicYear: filters.academicYear,
        semester: filters.semester,
        isActive: filters.isActive ?? true,
      },
    };
  }

  async getScheduleById(scheduleId: string) {
    this.assertValidScheduleId(scheduleId);

    const schedule = await scheduleRepository.findById(scheduleId);
    if (!schedule) {
      throw createServiceError("Schedule not found", 404);
    }

    const weeklySchedule = parseWeeklySchedule(schedule.weeklySchedule);
    const subjectIds = extractUniqueSubjectIds(weeklySchedule);
    const subjects = await scheduleRepository.findSubjectsByIds(subjectIds);
    const subjectMap = toSubjectMap(subjects);
    const classMap = await this.resolveClassMap(weeklySchedule);

    return toLegacySchedule(schedule, subjectMap, classMap);
  }

  async getLatestScheduleForTeacher(teacherId: string) {
    await this.ensureTeacherExists(teacherId);

    const [latest] = await scheduleRepository.findActiveByTeacher(teacherId);
    if (!latest) {
      return null;
    }

    const weeklySchedule = parseWeeklySchedule(latest.weeklySchedule);
    const subjectIds = extractUniqueSubjectIds(weeklySchedule);
    const subjects = await scheduleRepository.findSubjectsByIds(subjectIds);
    const subjectMap = toSubjectMap(subjects);
    const classMap = await this.resolveClassMap(weeklySchedule);

    return toLegacySchedule(latest, subjectMap, classMap);
  }

  async updateSchedule(scheduleId: string, data: UpdateScheduleDto) {
    this.assertValidScheduleId(scheduleId);

    const existing = await scheduleRepository.findById(scheduleId);
    if (!existing) {
      throw createServiceError("Schedule not found", 404);
    }

    const teacherId = data.teacherId || existing.teacherId;

    await this.ensureTeacherExists(teacherId);

    const existingWeeklySchedule = parseWeeklySchedule(existing.weeklySchedule);
    const normalizedWeeklySchedule = data.weeklySchedule
      ? normalizeWeeklySchedule(data.weeklySchedule)
      : existingWeeklySchedule;

    this.validateDuplicateEntries(normalizedWeeklySchedule);

    const conflicts: ScheduleConflict[] = [
      ...this.collectTeacherSelfConflicts(normalizedWeeklySchedule),
      ...(await this.collectClassConflicts(normalizedWeeklySchedule, scheduleId)),
    ];

    if (conflicts.length > 0 && !data.acknowledgeConflicts) {
      throw createServiceError(
        "Scheduling conflicts detected. Review and confirm to proceed.",
        409,
        { conflicts }
      );
    }

    const effectiveFrom =
      data.effectiveFrom !== undefined
        ? parseDateString(data.effectiveFrom, "effectiveFrom")
        : existing.effectiveFrom;

    const parsedEffectiveUntil = parseOptionalDateString(data.effectiveUntil);
    const effectiveUntil =
      parsedEffectiveUntil === undefined ? existing.effectiveUntil : parsedEffectiveUntil;

    validateEffectiveDateWindow(effectiveFrom, effectiveUntil);

    const existingActiveSchedules = await scheduleRepository.findActiveByTeacher(
      teacherId,
      scheduleId
    );

    for (const activeSchedule of existingActiveSchedules) {
      if (
        dateRangesOverlap(
          activeSchedule.effectiveFrom,
          activeSchedule.effectiveUntil,
          effectiveFrom,
          effectiveUntil
        )
      ) {
        throw createServiceError(
          "An active schedule already exists for this teacher in the given time period",
          409
        );
      }
    }

    const subjectMap = await this.validateSubjectReferences(normalizedWeeklySchedule);

    const updated = await scheduleRepository.updateById(scheduleId, {
      teacherId,
      academicYear:
        data.academicYear !== undefined
          ? data.academicYear.trim() || null
          : existing.academicYear,
      semester:
        data.semester !== undefined
          ? data.semester.trim() || null
          : existing.semester,
      weeklySchedule: normalizedWeeklySchedule as unknown as Prisma.InputJsonValue,
      effectiveFrom,
      effectiveUntil,
      isActive: data.isActive ?? existing.isActive,
      notes: data.notes !== undefined ? data.notes.trim() || null : existing.notes,
      totalHoursPerWeek: calculateTotalHours(normalizedWeeklySchedule),
    });

    scheduleCache.clear();

    const classMap = await this.resolveClassMap(normalizedWeeklySchedule);

    return toLegacySchedule(updated, subjectMap, classMap);
  }

  async deleteSchedule(scheduleId: string) {
    this.assertValidScheduleId(scheduleId);

    const existing = await scheduleRepository.findById(scheduleId);
    if (!existing) {
      throw createServiceError("Schedule not found", 404);
    }

    await scheduleRepository.softDeleteById(scheduleId);
    scheduleCache.clear();

    return {
      message: "Schedule deleted successfully",
    };
  }

  async permanentlyDeleteSchedule(scheduleId: string) {
    this.assertValidScheduleId(scheduleId);

    const existing = await scheduleRepository.findById(scheduleId);
    if (!existing) {
      throw createServiceError("Schedule not found", 404);
    }

    await scheduleRepository.permanentlyDeleteById(scheduleId);
    scheduleCache.clear();

    return {
      message: "Schedule permanently deleted",
    };
  }

  normalizeFilters(query: ListScheduleQueryDto): ScheduleFilters {
    return {
      teacherId: query.teacherId || undefined,
      academicYear: query.academicYear || undefined,
      semester: query.semester || undefined,
      isActive: query.isActive,
    };
  }
}

export { createServiceError };
export const scheduleService = new ScheduleService();
