import { toNepalDateString } from "../../lib/nepal-time";
import { toMinutes } from "../../lib/time-overlap";
import { HolidayLookup, loadHolidayLookup } from "../calendar/calendar.service";
import { routineRepository, TeachingRoutinePeriod } from "../routine/routine.repo";
import { LogbookAnalyticsQueryDto } from "./logbook.dto";
import { LogbookAnalyticsRow, logbookRepository } from "./logbook.repo";
import { createServiceError } from "./logbook.service";

const MAX_RANGE_DAYS = 366;
const MAX_MISSED_ROWS = 300;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const APPROVED_STATUSES = new Set(["Coordinator Approved", "Completed"]);

type Counter = Map<string, number>;

export interface TeacherAnalytics {
  teacherId: string;
  teacherName: string;
  entries: number;
  minutes: number;
  approved: number;
  rejected: number;
  pending: number;
  late: number;
  lastEntryDate: string | null;
  expectedPeriods: number;
  loggedPeriods: number;
  compliancePct: number | null;
}

export interface MissedPeriod {
  date: string;
  teacherId: string;
  teacherName: string;
  classLabel: string;
  subjectName: string;
  startTime: string;
  endTime: string;
}

export interface SyllabusCoverage {
  classId: string;
  classLabel: string;
  subjectId: string;
  subjectName: string;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  coveragePct: number;
  entriesInRange: number;
}

const toDayKey = (date: Date) => date.toISOString().slice(0, 10);
const dayKeyToDate = (key: string) => new Date(`${key}T00:00:00.000Z`);
const addDays = (key: string, days: number) => toDayKey(new Date(dayKeyToDate(key).getTime() + days * DAY_MS));
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

const eachDay = (from: string, to: string) => {
  const days: string[] = [];
  for (let key = from; key <= to; key = addDays(key, 1)) days.push(key);
  return days;
};

const increment = (counter: Counter, key: string, by = 1) => counter.set(key, (counter.get(key) ?? 0) + by);

const sortedCounts = (counter: Counter) =>
  Array.from(counter, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);

// A teacher can only be in one place at a time, so (teacher, day, start time)
// identifies a taught period regardless of how class/section ids were stored.
const periodKey = (teacherId: string, day: string, startTime: string) =>
  `${teacherId}|${day}|${toMinutes(startTime)}`;

const matchesClass = (classId: string | undefined, ...candidates: (string | null)[]) =>
  !classId || candidates.includes(classId);

const isEffectiveOn = (period: TeachingRoutinePeriod, day: string) =>
  toDayKey(period.routine.effectiveFrom) <= day &&
  (!period.routine.effectiveUntil || toDayKey(period.routine.effectiveUntil) >= day);

const countTopics = (units: unknown) => {
  let total = 0;
  let completed = 0;
  let inProgress = 0;
  if (!Array.isArray(units)) return { total, completed, inProgress };

  for (const unit of units as { topics?: { completionStatus?: string }[] }[]) {
    for (const topic of unit.topics ?? []) {
      total += 1;
      if (topic.completionStatus === "COMPLETE") completed += 1;
      else if (topic.completionStatus === "IN_PROGRESS") inProgress += 1;
    }
  }
  return { total, completed, inProgress };
};

class LogbookAnalyticsService {
  private validateRange(startDate: string, endDate: string) {
    const span = (dayKeyToDate(endDate).getTime() - dayKeyToDate(startDate).getTime()) / DAY_MS + 1;
    if (Number.isNaN(span)) throw createServiceError("Invalid date range", 400);
    if (span > MAX_RANGE_DAYS) {
      throw createServiceError(`Date range cannot exceed ${MAX_RANGE_DAYS} days`, 400);
    }
  }

  private buildLogbookWhere(query: LogbookAnalyticsQueryDto) {
    const clauses: Record<string, unknown>[] = [
      {
        sessionDate: {
          gte: dayKeyToDate(query.startDate),
          lt: dayKeyToDate(addDays(query.endDate, 1)),
        },
      },
    ];
    if (query.teacherId) clauses.push({ teacherId: query.teacherId });
    if (query.subjectId) clauses.push({ subjectId: query.subjectId });
    if (query.classId) clauses.push({ OR: [{ classId: query.classId }, { sectionId: query.classId }] });
    return { AND: clauses };
  }

  private async classLabeller(ids: Iterable<string | null>) {
    const names = await logbookRepository.findClassNames(
      Array.from(new Set(Array.from(ids).filter((id): id is string => Boolean(id))))
    );
    return (classId: string, sectionId?: string | null) => {
      const className = names.get(classId) ?? "Class";
      const sectionName = sectionId ? names.get(sectionId) : undefined;
      if (!sectionName || sectionName.includes(className)) return sectionName ?? className;
      return `${className} (${sectionName})`;
    };
  }

  async getAnalytics(query: LogbookAnalyticsQueryDto) {
    this.validateRange(query.startDate, query.endDate);

    const [logbooks, allPeriods, isHoliday] = await Promise.all([
      logbookRepository.findForAnalytics(this.buildLogbookWhere(query)),
      routineRepository.findTeachingPeriods({ teacherId: query.teacherId, subjectId: query.subjectId }),
      loadHolidayLookup(query.startDate, query.endDate),
    ]);
    const periods = allPeriods.filter((p) => matchesClass(query.classId, p.routine.classId, p.routine.sectionId));

    const syllabi = await logbookRepository.findActiveSyllabi({
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    });

    const labelClass = await this.classLabeller([
      ...logbooks.flatMap((l) => [l.classId, l.sectionId]),
      ...periods.flatMap((p) => [p.routine.classId, p.routine.sectionId]),
      ...syllabi.map((s) => s.classId),
    ]);

    const teachers = new Map<string, TeacherAnalytics>();
    const teacherRow = (teacherId: string, teacherName: string) => {
      let row = teachers.get(teacherId);
      if (!row) {
        row = {
          teacherId,
          teacherName,
          entries: 0,
          minutes: 0,
          approved: 0,
          rejected: 0,
          pending: 0,
          late: 0,
          lastEntryDate: null,
          expectedPeriods: 0,
          loggedPeriods: 0,
          compliancePct: null,
        };
        teachers.set(teacherId, row);
      } else if (!row.teacherName && teacherName) {
        row.teacherName = teacherName;
      }
      return row;
    };

    const summary = this.summarizeLogbooks(logbooks, teacherRow);
    const compliance = this.computeCompliance(query, periods, logbooks, teacherRow, labelClass, isHoliday);

    for (const row of teachers.values()) {
      row.compliancePct = percent(row.loggedPeriods, row.expectedPeriods);
    }

    return {
      range: { startDate: query.startDate, endDate: query.endDate },
      summary: {
        ...summary.totals,
        activeTeachers: summary.activeTeachers,
        classesCovered: summary.classesCovered,
        expectedPeriods: compliance.expected,
        loggedPeriods: compliance.logged,
        compliancePct: percent(compliance.logged, compliance.expected),
        complianceThrough: compliance.through,
      },
      trend: eachDay(query.startDate, query.endDate).map((date) => ({
        date,
        entries: summary.trend.get(date)?.entries ?? 0,
        minutes: summary.trend.get(date)?.minutes ?? 0,
      })),
      methodology: sortedCounts(summary.methodology),
      media: sortedCounts(summary.media),
      teachers: Array.from(teachers.values()).sort((a, b) => b.entries - a.entries),
      missed: compliance.missed,
      missedTotal: compliance.expected - compliance.logged,
      syllabus: this.computeSyllabusCoverage(query, syllabi, logbooks, periods, labelClass),
    };
  }

  private summarizeLogbooks(
    logbooks: LogbookAnalyticsRow[],
    teacherRow: (id: string, name: string) => TeacherAnalytics
  ) {
    const totals = { totalEntries: 0, totalMinutes: 0, approved: 0, rejected: 0, pending: 0, lateEntries: 0 };
    const trend = new Map<string, { entries: number; minutes: number }>();
    const methodology: Counter = new Map();
    const media: Counter = new Map();
    const classes = new Set<string>();

    for (const log of logbooks) {
      const day = toDayKey(log.sessionDate);
      const row = teacherRow(log.teacherId, log.teacher?.fullname ?? "");

      totals.totalEntries += 1;
      totals.totalMinutes += log.duration;
      row.entries += 1;
      row.minutes += log.duration;

      if (APPROVED_STATUSES.has(log.status)) {
        totals.approved += 1;
        row.approved += 1;
      } else if (log.status === "Rejected") {
        totals.rejected += 1;
        row.rejected += 1;
      } else {
        totals.pending += 1;
        row.pending += 1;
      }

      if (log.isLateEntry) {
        totals.lateEntries += 1;
        row.late += 1;
      }
      if (!row.lastEntryDate || day > row.lastEntryDate) row.lastEntryDate = day;

      const point = trend.get(day) ?? { entries: 0, minutes: 0 };
      point.entries += 1;
      point.minutes += log.duration;
      trend.set(day, point);

      increment(methodology, log.methodology || "Unspecified");
      increment(media, log.media || "Unspecified");
      classes.add(`${log.classId}|${log.sectionId ?? ""}`);
    }

    const activeTeachers = new Set(logbooks.map((log) => log.teacherId)).size;
    return { totals, trend, methodology, media, activeTeachers, classesCovered: classes.size };
  }

  /**
   * Expected = every staffed routine period on each day of the range up to
   * today (future days can't be missed yet); logged = those with a matching
   * logbook entry. Calendar holidays for the period's class are skipped.
   */
  private computeCompliance(
    query: LogbookAnalyticsQueryDto,
    periods: TeachingRoutinePeriod[],
    logbooks: LogbookAnalyticsRow[],
    teacherRow: (id: string, name: string) => TeacherAnalytics,
    labelClass: (classId: string, sectionId?: string | null) => string,
    isHoliday: HolidayLookup
  ) {
    const today = toNepalDateString(new Date());
    const through = query.endDate < today ? query.endDate : today;

    const loggedKeys = new Set(
      logbooks.map((log) => periodKey(log.teacherId, toDayKey(log.sessionDate), log.startTime))
    );

    const periodsByDay = new Map<string, TeachingRoutinePeriod[]>();
    for (const period of periods) {
      const day = period.dayOfWeek.toLowerCase();
      if (!periodsByDay.has(day)) periodsByDay.set(day, []);
      periodsByDay.get(day)!.push(period);
    }

    let expected = 0;
    let logged = 0;
    const missed: MissedPeriod[] = [];

    for (const day of query.startDate <= through ? eachDay(query.startDate, through) : []) {
      const dayName = DAY_NAMES[dayKeyToDate(day).getUTCDay()];
      for (const period of periodsByDay.get(dayName) ?? []) {
        if (!isEffectiveOn(period, day)) continue;
        if (isHoliday(day, period.routine.classId, period.routine.sectionId)) continue;

        const row = teacherRow(period.teacherId, period.teacher?.fullname ?? "");
        expected += 1;
        row.expectedPeriods += 1;

        if (loggedKeys.has(periodKey(period.teacherId, day, period.slot.startTime))) {
          logged += 1;
          row.loggedPeriods += 1;
        } else {
          missed.push({
            date: day,
            teacherId: period.teacherId,
            teacherName: period.teacher?.fullname ?? "",
            classLabel: labelClass(period.routine.classId, period.routine.sectionId),
            subjectName: period.subject?.name ?? "",
            startTime: period.slot.startTime,
            endTime: period.slot.endTime,
          });
        }
      }
    }

    missed.sort((a, b) => b.date.localeCompare(a.date) || toMinutes(a.startTime) - toMinutes(b.startTime));
    return { expected, logged, through, missed: missed.slice(0, MAX_MISSED_ROWS) };
  }

  private computeSyllabusCoverage(
    query: LogbookAnalyticsQueryDto,
    syllabi: Awaited<ReturnType<typeof logbookRepository.findActiveSyllabi>>,
    logbooks: LogbookAnalyticsRow[],
    periods: TeachingRoutinePeriod[],
    labelClass: (classId: string, sectionId?: string | null) => string
  ): SyllabusCoverage[] {
    const entriesByPair: Counter = new Map();
    for (const log of logbooks) {
      increment(entriesByPair, `${log.classId}|${log.subjectId}`);
      if (log.sectionId) increment(entriesByPair, `${log.sectionId}|${log.subjectId}`);
    }

    // With a teacher selected, only show the class/subject pairs they teach.
    const teacherPairs = query.teacherId
      ? new Set([
          ...periods.flatMap((p) => [`${p.routine.classId}|${p.subjectId}`, `${p.routine.sectionId}|${p.subjectId}`]),
          ...entriesByPair.keys(),
        ])
      : null;

    return syllabi
      .filter((s) => matchesClass(query.classId, s.classId))
      .filter((s) => !teacherPairs || teacherPairs.has(`${s.classId}|${s.subjectId}`))
      .map((s) => {
        const topics = countTopics(s.units);
        return {
          classId: s.classId,
          classLabel: labelClass(s.classId),
          subjectId: s.subjectId,
          subjectName: s.subject?.name ?? "",
          totalTopics: topics.total,
          completedTopics: topics.completed,
          inProgressTopics: topics.inProgress,
          coveragePct: percent(topics.completed, topics.total) ?? 0,
          entriesInRange: entriesByPair.get(`${s.classId}|${s.subjectId}`) ?? 0,
        };
      })
      .sort((a, b) => a.classLabel.localeCompare(b.classLabel) || a.subjectName.localeCompare(b.subjectName));
  }
}

export const logbookAnalyticsService = new LogbookAnalyticsService();
