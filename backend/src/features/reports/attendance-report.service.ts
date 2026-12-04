import { toNepalDateString } from "../../lib/nepal-time";
import { eachDayKey, isWeekendDay } from "../../lib/school-days";
import { HolidayLookup, loadHolidayLookup } from "../calendar/calendar.service";
import { staffAttendanceService } from "../staff-attendance/staff-attendance.service";
import { studentAttendanceService } from "../student-attendance/student-attendance.service";
import { AttendanceReportQuery } from "./reports.dto";
import { reportsRepository } from "./reports.repo";
import { loadClassLabeller, percent } from "./report-utils";

export const LOW_ATTENDANCE_THRESHOLD = 75;
const MAX_LIST_ROWS = 300;

type DayKind = "school" | "weekend" | "holiday" | "upcoming";

type Status = "present" | "late" | "halfday" | "absent" | "leave" | "needs_review" | null;

interface Tally {
  present: number;
  late: number;
  halfday: number;
  absent: number;
  leave: number;
  needsReview: number;
  /** Counted school days: every outcome above, with unmarked days as absent. */
  days: number;
}

const emptyTally = (): Tally => ({ present: 0, late: 0, halfday: 0, absent: 0, leave: 0, needsReview: 0, days: 0 });

/** Present, late and half days all count as attended (same rule as the web app). */
const attended = (tally: Tally) => tally.present + tally.late + tally.halfday;

const addStatus = (tally: Tally, status: Status) => {
  tally.days += 1;
  if (status === "present") tally.present += 1;
  else if (status === "late") tally.late += 1;
  else if (status === "halfday") tally.halfday += 1;
  else if (status === "leave") tally.leave += 1;
  else if (status === "needs_review") tally.needsReview += 1;
  else tally.absent += 1;
};

const mergeInto = (target: Tally, source: Tally) => {
  (Object.keys(target) as (keyof Tally)[]).forEach((key) => (target[key] += source[key]));
};

const statusBreakdown = (tally: Tally) => ({
  present: tally.present,
  late: tally.late,
  halfday: tally.halfday,
  absent: tally.absent,
  leave: tally.leave,
  needsReview: tally.needsReview,
});

interface DayPoint {
  date: string;
  kind: DayKind;
  attended: number;
  counted: number;
}

class AttendanceReportService {
  async getReport(query: AttendanceReportQuery) {
    const today = toNepalDateString(new Date());
    const through = query.endDate < today ? query.endDate : today;
    const hasPast = query.startDate <= through;

    const [isHoliday, studentRows, staffRows] = await Promise.all([
      loadHolidayLookup(query.startDate, query.endDate),
      hasPast ? studentAttendanceService.listForRange(query.startDate, through) : Promise.resolve([]),
      hasPast
        ? staffAttendanceService.listForRange(query.startDate, through, query.departmentId)
        : Promise.resolve([]),
    ]);

    const dayKinds = new Map<string, DayKind>(
      eachDayKey(query.startDate, query.endDate).map((day) => [day, this.classify(day, today, isHoliday)])
    );

    const students = query.classId
      ? studentRows.filter((row) => row.classId === query.classId || row.sectionId === query.classId)
      : studentRows;

    const studentReport = await this.buildStudents(students, dayKinds, isHoliday);
    const staffReport = await this.buildStaff(staffRows, dayKinds);

    const kinds = Array.from(dayKinds.values());
    return {
      range: { startDate: query.startDate, endDate: query.endDate },
      through,
      threshold: LOW_ATTENDANCE_THRESHOLD,
      calendar: {
        schoolDays: kinds.filter((kind) => kind === "school").length,
        holidays: kinds.filter((kind) => kind === "holiday").length,
        weekends: kinds.filter((kind) => kind === "weekend").length,
      },
      students: studentReport,
      staff: staffReport,
    };
  }

  private classify(day: string, today: string, isHoliday: HolidayLookup): DayKind {
    if (day > today) return "upcoming";
    if (isWeekendDay(day)) return "weekend";
    if (isHoliday(day)) return "holiday";
    return "school";
  }

  private trend(points: Map<string, DayPoint>) {
    return Array.from(points.values()).map((point) => ({
      date: point.date,
      kind: point.kind,
      attended: point.attended,
      counted: point.counted,
      rate: point.kind === "school" ? percent(point.attended, point.counted) : null,
    }));
  }

  private emptyPoints(dayKinds: Map<string, DayKind>) {
    return new Map<string, DayPoint>(
      Array.from(dayKinds, ([date, kind]) => [date, { date, kind, attended: 0, counted: 0 }])
    );
  }

  private async buildStudents(
    rows: Awaited<ReturnType<typeof studentAttendanceService.listForRange>>,
    dayKinds: Map<string, DayKind>,
    isHoliday: HolidayLookup
  ) {
    const people = new Map<string, { name: string; rollNumber: string | null; groupId: string | null; tally: Tally }>();
    const points = this.emptyPoints(dayKinds);
    const total = emptyTally();

    for (const row of rows) {
      const kind = dayKinds.get(row.date);
      // A class-only holiday leaves the day a school day for everyone else.
      if (kind !== "school" || isHoliday(row.date, row.classId, row.sectionId)) continue;

      let person = people.get(row.userId);
      if (!person) {
        person = { name: row.fullname, rollNumber: row.rollNumber, groupId: row.sectionId || row.classId, tally: emptyTally() };
        people.set(row.userId, person);
      }
      addStatus(person.tally, row.status as Status);
      addStatus(total, row.status as Status);

      const point = points.get(row.date)!;
      point.counted += 1;
      if (["present", "late", "halfday"].includes(row.status ?? "")) point.attended += 1;
    }

    const classLabel = await loadClassLabeller(Array.from(people.values(), (p) => p.groupId));

    const groups = new Map<string, { students: number; tally: Tally; low: number }>();
    const members = Array.from(people, ([userId, person]) => {
      const rate = percent(attended(person.tally), person.tally.days);
      const key = person.groupId ?? "";
      const group = groups.get(key) ?? { students: 0, tally: emptyTally(), low: 0 };
      group.students += 1;
      mergeInto(group.tally, person.tally);
      if (rate != null && rate < LOW_ATTENDANCE_THRESHOLD) group.low += 1;
      groups.set(key, group);

      return {
        userId,
        name: person.name,
        rollNumber: person.rollNumber,
        classLabel: classLabel.label(person.groupId),
        attended: attended(person.tally),
        absent: person.tally.absent,
        leave: person.tally.leave,
        schoolDays: person.tally.days,
        rate,
      };
    });

    const low = members
      .filter((m) => m.rate != null && m.rate < LOW_ATTENDANCE_THRESHOLD)
      .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || a.name.localeCompare(b.name));

    return {
      summary: {
        members: members.length,
        avgRate: percent(attended(total), total.days),
        lowCount: low.length,
      },
      status: statusBreakdown(total),
      trend: this.trend(points),
      classes: Array.from(groups, ([groupId, group]) => ({
        classId: groupId || null,
        classLabel: classLabel.label(groupId || null),
        students: group.students,
        avgRate: percent(attended(group.tally), group.tally.days),
        absentDays: group.tally.absent,
        low: group.low,
      })).sort((a, b) => a.classLabel.localeCompare(b.classLabel)),
      low: low.slice(0, MAX_LIST_ROWS),
    };
  }

  private async buildStaff(
    rows: Awaited<ReturnType<typeof staffAttendanceService.listForRange>>,
    dayKinds: Map<string, DayKind>
  ) {
    const people = new Map<string, { name: string; departmentId: string | null; tally: Tally }>();
    const points = this.emptyPoints(dayKinds);
    const total = emptyTally();

    for (const row of rows) {
      if (dayKinds.get(row.date) !== "school") continue;
      let person = people.get(row.userId);
      if (!person) {
        person = { name: row.fullname, departmentId: row.departmentId, tally: emptyTally() };
        people.set(row.userId, person);
      }
      addStatus(person.tally, row.status as Status);
      addStatus(total, row.status as Status);

      const point = points.get(row.date)!;
      point.counted += 1;
      if (["present", "late", "halfday"].includes(row.status ?? "")) point.attended += 1;
    }

    const departments = people.size ? await reportsRepository.findDepartmentNames() : new Map<string, string>();
    const staff = Array.from(people, ([userId, person]) => ({
      userId,
      name: person.name,
      department: person.departmentId ? departments.get(person.departmentId) ?? "—" : "—",
      attended: attended(person.tally),
      late: person.tally.late,
      absent: person.tally.absent,
      leave: person.tally.leave,
      needsReview: person.tally.needsReview,
      schoolDays: person.tally.days,
      rate: percent(attended(person.tally), person.tally.days),
    })).sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || a.name.localeCompare(b.name));

    return {
      summary: {
        members: staff.length,
        avgRate: percent(attended(total), total.days),
        lowCount: staff.filter((s) => s.rate != null && s.rate < LOW_ATTENDANCE_THRESHOLD).length,
      },
      status: statusBreakdown(total),
      trend: this.trend(points),
      people: staff,
    };
  }
}

export const attendanceReportService = new AttendanceReportService();
