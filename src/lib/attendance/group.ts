import { type CalendarSystem, type DayKey, type DayRange, dayOfMonth, eachDay } from "@/lib/calendar";
import { classifyDay, type DayKind, type HolidaySet } from "./days";
import { type AttendanceRowLike, buildAttendanceStats, formatRate, isPresentLike } from "./stats";

export interface DaySummary {
  date: DayKey;
  kind: DayKind;
  present: number;
  late: number;
  halfday: number;
  absent: number;
  leave: number;
  needsReview: number;
  notMarked: number;
}

const emptySummary = (date: DayKey, kind: DayKind): DaySummary => ({
  date,
  kind,
  present: 0,
  late: 0,
  halfday: 0,
  absent: 0,
  leave: 0,
  needsReview: 0,
  notMarked: 0,
});

const groupByDate = <T extends { date: DayKey }>(rows: readonly T[]) => {
  const map = new Map<DayKey, T[]>();
  for (const row of rows) {
    const bucket = map.get(row.date);
    if (bucket) bucket.push(row);
    else map.set(row.date, [row]);
  }
  return map;
};

/** One line per day of the range: how many members were in each status. */
export const buildDaySummaries = (
  rows: readonly AttendanceRowLike[],
  range: DayRange,
  today: DayKey,
  holidays?: HolidaySet,
): DaySummary[] => {
  const byDate = groupByDate(rows);
  return eachDay(range).map((date) => {
    const summary = emptySummary(date, classifyDay(date, today, holidays));
    if (summary.kind !== "school") return summary;

    for (const { status } of byDate.get(date) ?? []) {
      if (status === null) summary.notMarked += 1;
      else if (status === "needs_review") summary.needsReview += 1;
      else if (status === "halfday") summary.halfday += 1;
      else summary[status] += 1;
    }
    return summary;
  });
};

export interface GroupStats {
  members: number;
  schoolDays: number;
  /** Present, late and half days over every member's school days, whole percent. */
  averageAttendance: number;
  presentToday: number;
}

export const buildGroupStats = (rows: readonly AttendanceRowLike[], summaries: readonly DaySummary[], today: DayKey): GroupStats => {
  const members = new Set(rows.map((row) => row.userId)).size;
  const schoolDays = summaries.filter((day) => day.kind === "school");
  const attended = schoolDays.reduce((sum, day) => sum + day.present + day.late + day.halfday, 0);
  const possible = schoolDays.length * members;
  const presentToday = rows.filter((row) => row.date === today && isPresentLike(row.status)).length;

  return {
    members,
    schoolDays: schoolDays.length,
    averageAttendance: possible > 0 ? Math.round((attended / possible) * 100) : 0,
    presentToday,
  };
};

// ─── Person × day matrix (exports) ──────────────────────────────────────────

const STATUS_CODE: Record<Exclude<AttendanceRowLike["status"], null>, string> = {
  present: "P",
  late: "Lt",
  halfday: "HD",
  leave: "Lv",
  absent: "A",
  needs_review: "NR",
};

export const ATTENDANCE_CODE_LEGEND =
  "P = Present, Lt = Late, HD = Half Day, Lv = Leave, A = Absent, NR = Needs Review, W = Weekend (Saturday), H = Holiday, - = Upcoming";

export interface AttendanceMatrixRow {
  name: string;
  detail: string;
  codes: string[];
  present: number;
  absent: number;
  leave: number;
  needsReview: number;
  workingDays: number;
  percentage: string;
}

export interface AttendanceMatrix {
  /** Day-of-month in the school's calendar, one per column. */
  dayLabels: string[];
  rows: AttendanceMatrixRow[];
}

const cellCode = (kind: DayKind, status: AttendanceRowLike["status"]) => {
  if (kind === "weekend") return "W";
  if (kind === "holiday") return "H";
  if (kind === "upcoming") return "-";
  return STATUS_CODE[status ?? "absent"];
};

export const buildAttendanceMatrix = (
  rows: readonly AttendanceRowLike[],
  range: DayRange,
  system: CalendarSystem,
  today: DayKey,
  detailOf: (row: AttendanceRowLike) => string,
  holidays?: HolidaySet,
): AttendanceMatrix => {
  const days = eachDay(range);
  const kinds = days.map((key) => classifyDay(key, today, holidays));

  const byUser = new Map<string, AttendanceRowLike[]>();
  for (const row of rows) {
    const bucket = byUser.get(row.userId);
    if (bucket) bucket.push(row);
    else byUser.set(row.userId, [row]);
  }

  const matrixRows = Array.from(byUser.values())
    .map((userRows) => {
      const statusByDate = new Map(userRows.map((row) => [row.date, row.status]));
      const stats = buildAttendanceStats(userRows, range, today, holidays);
      return {
        name: userRows[0].fullname,
        detail: detailOf(userRows[0]),
        codes: days.map((key, i) => cellCode(kinds[i], statusByDate.get(key) ?? null)),
        present: stats.present,
        absent: stats.absent,
        leave: stats.leave,
        needsReview: stats.needsReview,
        workingDays: stats.workingDays,
        percentage: formatRate(stats.present, stats.workingDays),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return { dayLabels: days.map((key) => String(dayOfMonth(system, key))), rows: matrixRows };
};
