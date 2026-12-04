import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import {
  MONTHLY_CONFIG,
  addMonths,
  billingStartMonth,
  buildCycleConfig,
  cycleNoun,
  cycleRangeOf,
  cycleRangesBetween,
  defaultSemesters,
  formatMonthRange,
  monthsBetween,
  semesterViolation,
  type BillingCycle,
  type CycleConfig,
  type MonthRange,
} from "./billing-cycle";
import { periodEndMonthOf, schoolMonthKeyOf } from "./school-time";
import type { SaveCourseSessionInput } from "./course-session.dto";
import { installmentService } from "./installment.service";

const db = prisma as any;
const OPTION_HORIZON_MONTHS = 24;
const MAX_SESSION_MONTHS = 24;

type ServiceError = Error & { statusCode?: number };

const err = (msg: string, statusCode: number): ServiceError => {
  const e = new Error(msg) as ServiceError;
  e.statusCode = statusCode;
  return e;
};

type AdmissionLike = {
  classId: string;
  academicYearId?: string | null;
  academicYear?: string | null;
  admissionDate?: Date | string;
};

type YearRow = { id: string; title: string; englishStartDate: Date; englishEndDate: Date };
type CourseRow = { id: string; title: string; defaultBillingCycle: BillingCycle };
type SessionRow = {
  courseId: string;
  cycle: BillingCycle;
  startDate: Date;
  endDate: Date;
  semesters: MonthRange[] | null;
};

const monthKey = (date: Date | string) => schoolMonthKeyOf(new Date(date));

const findYear = (client: any, admission: AdmissionLike): Promise<YearRow | null> =>
  admission.academicYearId
    ? client.academicYear.findUnique({ where: { id: admission.academicYearId } })
    : admission.academicYear
      ? client.academicYear.findFirst({ where: { title: admission.academicYear } })
      : Promise.resolve(null);

/** A section has no course of its own; it inherits its parent class's. */
const courseIdOfClass = async (client: any, classId: string): Promise<string | null> => {
  const row = await client.class.findUnique({
    where: { id: classId },
    select: { courseId: true, parentClass: true },
  });
  if (!row) return null;
  if (row.courseId || !row.parentClass) return row.courseId ?? null;
  const parent = await client.class.findUnique({
    where: { id: row.parentClass },
    select: { courseId: true },
  });
  return parent?.courseId ?? null;
};

/** The academic year's SEMESTER terms as month ranges stretched over the session. */
const semestersFromTerms = async (
  client: any,
  academicYearId: string,
  start: string,
  end: string,
): Promise<MonthRange[] | null> => {
  const terms = await client.academicTerm.findMany({
    where: { academicYearId, termType: "SEMESTER" },
    orderBy: { sequence: "asc" },
    select: { startDate: true },
  });
  if (terms.length < 2) return null;
  const starts = terms.map((t: any) => monthKey(t.startDate));
  starts[0] = start;
  const ranges = starts.map((s: string, i: number) => ({
    start: s,
    end: i + 1 < starts.length ? addMonths(starts[i + 1], -1) : end,
  }));
  return semesterViolation(ranges, start, end) ? null : ranges;
};

/** Effective session of a course in a year: its stored row, else the year's dates and course default. */
const sessionConfig = async (
  client: any,
  year: YearRow,
  course: CourseRow | null,
  row: SessionRow | null,
): Promise<CycleConfig> => {
  const cycle = row?.cycle ?? course?.defaultBillingCycle ?? "MONTHLY";
  const sessionStart = monthKey(row?.startDate ?? year.englishStartDate);
  const sessionEnd = periodEndMonthOf(row?.endDate ?? year.englishEndDate);
  const semesters =
    cycle === "SEMESTER"
      ? (row?.semesters ?? (await semestersFromTerms(client, year.id, sessionStart, sessionEnd)))
      : null;
  return buildCycleConfig({
    cycle,
    sessionStart,
    sessionEnd,
    semesters,
  });
};

const loadConfig = async (client: any, admission: AdmissionLike): Promise<CycleConfig> => {
  const year = await findYear(client, admission);
  if (!year) return MONTHLY_CONFIG;
  const courseId = await courseIdOfClass(client, admission.classId);
  const [course, row] = courseId
    ? await Promise.all([
        client.course.findUnique({ where: { id: courseId } }),
        client.courseSession.findFirst({ where: { courseId, academicYearId: year.id } }),
      ])
    : [null, null];
  return sessionConfig(client, year, course, row);
};

/**
 * Billing cycle of an admission (its course's session in its academic year),
 * memoised per class + year so a billing run resolves each combination once.
 */
export const createCycleResolver = (client: any = db) => {
  const cache = new Map<string, Promise<CycleConfig>>();
  return (admission: AdmissionLike): Promise<CycleConfig> => {
    const key = `${admission.classId}|${admission.academicYearId ?? admission.academicYear ?? ""}`;
    let hit = cache.get(key);
    if (!hit) {
      hit = loadConfig(client, admission);
      cache.set(key, hit);
    }
    return hit;
  };
};

export const resolveCycleConfig = (client: any, admission: AdmissionLike) => loadConfig(client, admission);

const activeAdmissionOf = (studentUserId: string) =>
  db.accountingAdmission.findFirst({
    where: { studentUserId, status: "active" },
    orderBy: { admissionDate: "desc" },
  });

/** The student's current billing cycle; monthly when not admitted. */
export const cycleConfigForStudent = async (studentUserId: string): Promise<CycleConfig> => {
  const admission = await activeAdmissionOf(studentUserId);
  return admission ? loadConfig(db, admission) : MONTHLY_CONFIG;
};

const resolveYear = async (academicYearId?: string): Promise<YearRow | null> => {
  if (academicYearId) {
    const year = await db.academicYear.findUnique({ where: { id: academicYearId } });
    if (!year) throw err("Academic year not found", 404);
    return year;
  }
  return (
    (await db.academicYear.findFirst({ where: { isDefault: true } })) ??
    (await db.academicYear.findFirst({ orderBy: { englishStartDate: "desc" } }))
  );
};

/** Admissions of a year: by FK, or by title for rows written before the FK. */
export const yearAdmissionFilter = (year: { id: string; title: string }) => ({
  OR: [{ academicYearId: year.id }, { academicYearId: null, academicYear: year.title }],
});

/** Course of every class (sections resolve through their parent). */
const courseByClassMap = async (): Promise<Map<string, string | null>> => {
  const classes = await db.class.findMany({ select: { id: true, courseId: true, parentClass: true } });
  const own = new Map<string, string | null>(classes.map((c: any) => [c.id, c.courseId]));
  return new Map(
    classes.map((c: any) => [c.id, c.courseId ?? (c.parentClass ? (own.get(c.parentClass) ?? null) : null)]),
  );
};

/** Course ids that already have a successful bill in the given year. */
const billedCourseIds = async (year: YearRow): Promise<Set<string>> => {
  const admissions = await db.accountingAdmission.findMany({
    where: yearAdmissionFilter(year),
    select: { id: true, classId: true },
  });
  if (admissions.length === 0) return new Set();

  const [billed, courseByClass] = await Promise.all([
    db.monthlyBillingRun.findMany({
      where: { admissionId: { in: admissions.map((a: any) => a.id) }, status: "success" },
      select: { admissionId: true },
      distinct: ["admissionId"],
    }),
    courseByClassMap(),
  ]);
  const billedIds = new Set(billed.map((b: any) => b.admissionId));
  const courses = new Set<string>();
  for (const a of admissions) {
    const courseId = billedIds.has(a.id) ? courseByClass.get(a.classId) : null;
    if (courseId) courses.add(courseId);
  }
  return courses;
};

/** Ids of a course's admissions in a year (any status), for rebuilding schedules. */
export const courseAdmissionIds = async (courseId: string, year: { id: string; title: string }) => {
  const courseByClass = await courseByClassMap();
  const classIds = [...courseByClass.entries()].filter(([, c]) => c === courseId).map(([id]) => id);
  if (classIds.length === 0) return [];
  const rows = await db.accountingAdmission.findMany({
    where: { ...yearAdmissionFilter(year), classId: { in: classIds }, status: "active" },
    select: { id: true },
  });
  return rows.map((r: any) => r.id as string);
};

const toDate = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00+05:45`);

const sameMonths = (a: MonthRange[] | null | undefined, b: MonthRange[] | null | undefined) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Checks a session's dates and semesters (no DB) and returns the values to store. */
export const prepareSession = (data: SaveCourseSessionInput) => {
  const startDate = toDate(data.startDate);
  const endDate = toDate(data.endDate);
  const start = monthKey(startDate);
  const end = periodEndMonthOf(endDate);
  if (end < start) throw err("The session cannot end before it starts", 422);
  if (monthsBetween(start, end) + 1 > MAX_SESSION_MONTHS) {
    throw err(`A session can be at most ${MAX_SESSION_MONTHS} months long`, 422);
  }
  const semesters = data.cycle === "SEMESTER" ? (data.semesters ?? defaultSemesters(start, end)) : null;
  if (semesters) {
    const violation = semesterViolation(semesters, start, end);
    if (violation) throw err(violation, 422);
  }
  return { cycle: data.cycle, startDate, endDate, semesters };
};

class CourseSessionService {
  /** Rebuilds the upcoming installments of a course's students in the current year. */
  async rebuildSchedules(courseId: string) {
    const year = await resolveYear();
    if (year) await installmentService.rebuildQuietly(await courseAdmissionIds(courseId, year));
  }

  async listSessions(academicYearId?: string) {
    const year = await resolveYear(academicYearId);
    if (!year) return { academicYear: null, courses: [] };

    const [courses, rows, locked] = await Promise.all([
      db.course.findMany({ where: { isActive: true }, orderBy: { title: "asc" } }),
      db.courseSession.findMany({ where: { academicYearId: year.id } }),
      billedCourseIds(year),
    ]);
    const rowByCourse = new Map<string, SessionRow>(rows.map((r: any) => [r.courseId, r]));

    const sessions = await Promise.all(
      courses.map(async (course: CourseRow) => {
        const row = rowByCourse.get(course.id) ?? null;
        const config = await sessionConfig(db, year, course, row);
        return {
          courseId: course.id,
          title: course.title,
          defaultCycle: course.defaultBillingCycle,
          cycle: config.cycle,
          startDate: row?.startDate ?? year.englishStartDate,
          endDate: row?.endDate ?? year.englishEndDate,
          startMonth: config.sessionStart,
          endMonth: config.sessionEnd,
          semesters: config.cycle === "SEMESTER" ? config.ranges : [],
          isCustom: Boolean(row),
          locked: locked.has(course.id),
        };
      }),
    );

    return {
      academicYear: {
        id: year.id,
        title: year.title,
        startDate: year.englishStartDate,
        endDate: year.englishEndDate,
      },
      courses: sessions,
    };
  }

  /**
   * One session per course per academic year: it can be changed until the
   * first bill for that course in that year posts, then it is locked.
   * Returns the academic year it was saved for, or null when nothing changed.
   */
  async saveSession(
    courseId: string,
    data: SaveCourseSessionInput,
    actorId: string,
    options: { skipWithoutYear?: boolean } = {},
  ): Promise<YearRow | null> {
    const [course, year] = await Promise.all([
      db.course.findUnique({ where: { id: courseId } }),
      resolveYear(data.academicYearId),
    ]);
    if (!course) throw err("Course not found", 404);
    if (!year) {
      if (options.skipWithoutYear) return null;
      throw err("Create an academic year before setting a course session", 422);
    }

    const { startDate, endDate, semesters } = prepareSession(data);

    const existing = await db.courseSession.findFirst({
      where: { courseId, academicYearId: year.id },
    });
    const unchanged =
      existing &&
      existing.cycle === data.cycle &&
      new Date(existing.startDate).getTime() === startDate.getTime() &&
      new Date(existing.endDate).getTime() === endDate.getTime() &&
      sameMonths(existing.semesters, semesters);
    if (unchanged) return null;

    if ((await billedCourseIds(year)).has(courseId)) {
      throw err(
        `Fees for ${course.title} have already been billed in ${year.title}. Its session can be changed for the next academic year.`,
        409,
      );
    }

    const values = { cycle: data.cycle, startDate, endDate, semesters: semesters ?? Prisma.DbNull };
    if (existing) {
      await db.courseSession.update({
        where: { id: existing.id },
        data: { ...values, updatedBy: actorId },
      });
    } else {
      await db.courseSession.create({
        data: { courseId, academicYearId: year.id, ...values, createdBy: actorId },
      });
    }
    return year;
  }

  /** Cycles a scholarship can be awarded for, from the student's billing start onwards. */
  async listStudentCycles(studentUserId: string) {
    const admission = await activeAdmissionOf(studentUserId);
    const config = admission ? await loadConfig(db, admission) : MONTHLY_CONFIG;
    const today = schoolMonthKeyOf(new Date());
    const start = admission ? billingStartMonth(config, monthKey(admission.admissionDate)) : today;
    const from = start < today ? start : today;

    return {
      cycle: config.cycle,
      noun: cycleNoun(config.cycle),
      current: cycleRangeOf(config, today).start,
      sessionStart: config.sessionStart,
      sessionEnd: config.sessionEnd,
      options: cycleRangesBetween(config, from, addMonths(today, OPTION_HORIZON_MONTHS)).map((r) => ({
        start: r.start,
        end: r.end,
        label: formatMonthRange(r.start, r.end),
      })),
    };
  }
}

export const courseSessionService = new CourseSessionService();
