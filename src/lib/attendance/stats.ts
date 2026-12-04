import { type DayKey, type DayRange, eachDay, isInRange, toDayKey } from "@/lib/calendar";
import { classifyDay, type HolidaySet } from "./days";

/** A reconciled day's status as returned by the staff/student attendance APIs. */
export type ReconciledStatus = "present" | "absent" | "late" | "halfday" | "leave" | "needs_review" | null;

export interface AttendanceRowLike {
  userId: string;
  fullname: string;
  date: DayKey;
  status: ReconciledStatus;
}

/** What a calendar cell shows. `off` is a weekend, holiday or a day that hasn't happened yet. */
export type CalendarDayStatus = "present" | "absent" | "leave" | "review" | "off";

const PRESENT_LIKE: ReadonlySet<ReconciledStatus> = new Set(["present", "late", "halfday"]);

export const isPresentLike = (status: ReconciledStatus): boolean => PRESENT_LIKE.has(status);

/** Counted outcome of a school day; an unmarked day counts as absent. */
export type DayOutcome = "present" | "absent" | "leave" | "needs_review";

export const dayOutcome = (status: ReconciledStatus): DayOutcome => {
  if (status === "leave") return "leave";
  if (status === "needs_review") return "needs_review";
  return isPresentLike(status) ? "present" : "absent";
};

export const toCalendarStatus = (
  status: ReconciledStatus,
  key: DayKey,
  today: DayKey,
  holidays?: HolidaySet,
): CalendarDayStatus => {
  if (classifyDay(key, today, holidays) !== "school") return "off";
  const outcome = dayOutcome(status);
  return outcome === "needs_review" ? "review" : outcome;
};

export interface AttendanceStats {
  present: number;
  absent: number;
  leave: number;
  needsReview: number;
  workingDays: number;
  /** Present days over working days, one decimal. */
  attendanceRate: string;
}

export const formatRate = (part: number, whole: number): string =>
  whole > 0 ? ((part / whole) * 100).toFixed(1) : "0.0";

/** One person's tally over a range, from their reconciled rows. */
export const buildAttendanceStats = (
  rows: readonly Pick<AttendanceRowLike, "date" | "status">[],
  range: DayRange,
  today: DayKey,
  holidays?: HolidaySet,
): AttendanceStats => {
  const statusByDate = new Map(rows.map((row) => [row.date, row.status]));
  const tally = { present: 0, absent: 0, leave: 0, needs_review: 0 };
  let workingDays = 0;

  for (const key of eachDay(range)) {
    if (classifyDay(key, today, holidays) !== "school") continue;
    workingDays += 1;
    tally[dayOutcome(statusByDate.get(key) ?? null)] += 1;
  }

  return {
    present: tally.present,
    absent: tally.absent,
    leave: tally.leave,
    needsReview: tally.needs_review,
    workingDays,
    attendanceRate: formatRate(tally.present, workingDays),
  };
};

export interface PresenceStats {
  present: number;
  absent: number;
  schoolDays: number;
  /** Whole-number percentage. */
  rate: number;
}

/** The Nepali days on which any punch was recorded. */
export const presentDayKeys = (logs: readonly { timestamp: string }[]): Set<DayKey> => {
  const days = new Set<DayKey>();
  for (const log of logs) {
    const key = toDayKey(log.timestamp);
    if (key) days.add(key);
  }
  return days;
};

export const countPresentDays = (logs: readonly { timestamp: string }[], range: DayRange): number => {
  let count = 0;
  for (const key of presentDayKeys(logs)) if (isInRange(key, range)) count += 1;
  return count;
};

/** Tally for screens that only know which days had a punch (student/guardian apps). */
export const buildPresenceStats = (
  presentDays: ReadonlySet<DayKey>,
  range: DayRange,
  today: DayKey,
  holidays?: HolidaySet,
): PresenceStats => {
  let schoolDays = 0;
  let present = 0;
  for (const key of eachDay(range)) {
    if (classifyDay(key, today, holidays) !== "school") continue;
    schoolDays += 1;
    if (presentDays.has(key)) present += 1;
  }
  return {
    present,
    absent: schoolDays - present,
    schoolDays,
    rate: schoolDays > 0 ? Math.round((present / schoolDays) * 100) : 0,
  };
};
