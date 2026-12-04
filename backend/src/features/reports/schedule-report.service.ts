import { nepalToday, toNepalDateString } from "../../lib/nepal-time";
import { toMinutes } from "../../lib/time-overlap";
import { ScheduleReportQuery } from "./reports.dto";
import { reportsRepository, SchedulePeriodRow } from "./reports.repo";
import { increment, loadClassLabeller, round1, sortedCounts, Counter } from "./report-utils";

const WEEK_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const durationOf = (period: SchedulePeriodRow) =>
  Math.max(0, toMinutes(period.slot.endTime) - toMinutes(period.slot.startTime));

const groupIdOf = (period: SchedulePeriodRow) => period.routine.sectionId || period.routine.classId;

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

interface TeacherLoad {
  teacherId: string;
  name: string;
  periods: number;
  minutes: number;
  classes: Set<string>;
  subjects: Set<string>;
  perDay: Counter;
}

class ScheduleReportService {
  async getReport(query: ScheduleReportQuery) {
    const [allPeriods, teachers] = await Promise.all([
      reportsRepository.findRoutinePeriodsInForce(nepalToday()),
      reportsRepository.findActiveTeachers(),
    ]);

    const periods = allPeriods.filter(
      (p) =>
        (!query.classId || p.routine.classId === query.classId || p.routine.sectionId === query.classId) &&
        (!query.teacherId || p.teacherId === query.teacherId)
    );
    const classes = await loadClassLabeller(periods.map(groupIdOf));

    const loads = new Map<string, TeacherLoad>();
    const groups = new Map<string, { periods: number; unstaffed: number; minutes: number; subjects: Set<string> }>();
    const subjectLoad: Counter = new Map();
    const dayLoad: Counter = new Map(WEEK_DAYS.map((day) => [day, 0]));

    for (const period of periods) {
      const minutes = durationOf(period);
      const groupId = groupIdOf(period);
      const day = period.dayOfWeek.toLowerCase();

      const group = groups.get(groupId) ?? { periods: 0, unstaffed: 0, minutes: 0, subjects: new Set<string>() };
      group.periods += 1;
      group.minutes += minutes;
      if (!period.teacherId || !period.subjectId) group.unstaffed += 1;
      if (period.subjectId) group.subjects.add(period.subjectId);
      groups.set(groupId, group);

      increment(dayLoad, day);
      increment(subjectLoad, period.subject?.name ?? "No subject");

      if (!period.teacherId) continue;
      const load =
        loads.get(period.teacherId) ??
        ({
          teacherId: period.teacherId,
          name: period.teacher?.fullname ?? "Teacher",
          periods: 0,
          minutes: 0,
          classes: new Set<string>(),
          subjects: new Set<string>(),
          perDay: new Map(),
        } as TeacherLoad);
      load.periods += 1;
      load.minutes += minutes;
      load.classes.add(groupId);
      if (period.subjectId) load.subjects.add(period.subjectId);
      increment(load.perDay, day);
      loads.set(period.teacherId, load);
    }

    const teacherRows = Array.from(loads.values())
      .map((load) => {
        const [busiestDay, busiestCount] = Array.from(load.perDay).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
        return {
          teacherId: load.teacherId,
          name: load.name,
          periods: load.periods,
          minutes: load.minutes,
          classes: load.classes.size,
          subjects: load.subjects.size,
          daysTeaching: load.perDay.size,
          busiestDay: busiestDay ? capitalize(busiestDay) : null,
          busiestDayPeriods: busiestCount,
        };
      })
      .sort((a, b) => b.periods - a.periods || a.name.localeCompare(b.name));

    const filtered = !!query.classId || !!query.teacherId;
    const idle = filtered ? [] : teachers.filter((t) => !loads.has(t.id)).map((t) => ({ teacherId: t.id, name: t.fullname }));
    const totalMinutes = periods.reduce((sum, p) => sum + durationOf(p), 0);
    const conflicts = this.findConflicts(periods, classes.label);

    return {
      asOf: toNepalDateString(new Date()),
      summary: {
        periods: periods.length,
        teachingHours: round1(totalMinutes / 60),
        teachers: teacherRows.length,
        avgPeriodsPerTeacher: teacherRows.length ? round1(periods.filter((p) => p.teacherId).length / teacherRows.length) : null,
        unstaffed: periods.filter((p) => !p.teacherId || !p.subjectId).length,
        classes: groups.size,
        conflicts: conflicts.length,
      },
      teachers: teacherRows,
      idleTeachers: idle,
      classes: Array.from(groups, ([groupId, group]) => ({
        classId: groupId,
        classLabel: classes.label(groupId),
        periods: group.periods,
        hours: round1(group.minutes / 60),
        subjects: group.subjects.size,
        unstaffed: group.unstaffed,
      })).sort((a, b) => a.classLabel.localeCompare(b.classLabel)),
      days: WEEK_DAYS.map((day) => ({ label: capitalize(day), count: dayLoad.get(day) ?? 0 })).filter(
        (day) => day.count > 0 || day.label !== "Saturday"
      ),
      subjects: sortedCounts(subjectLoad),
      conflicts,
    };
  }

  /** The same teacher booked into overlapping periods on the same day. */
  private findConflicts(periods: SchedulePeriodRow[], classLabel: (id: string) => string) {
    const byTeacherDay = new Map<string, SchedulePeriodRow[]>();
    for (const period of periods) {
      if (!period.teacherId) continue;
      const key = `${period.teacherId}|${period.dayOfWeek.toLowerCase()}`;
      byTeacherDay.set(key, [...(byTeacherDay.get(key) ?? []), period]);
    }

    const conflicts: {
      teacherName: string;
      day: string;
      first: { classLabel: string; time: string };
      second: { classLabel: string; time: string };
    }[] = [];

    for (const list of byTeacherDay.values()) {
      const sorted = [...list].sort((a, b) => toMinutes(a.slot.startTime) - toMinutes(b.slot.startTime));
      for (let i = 0; i < sorted.length; i += 1) {
        for (let j = i + 1; j < sorted.length; j += 1) {
          const a = sorted[i];
          const b = sorted[j];
          if (toMinutes(b.slot.startTime) >= toMinutes(a.slot.endTime)) break;
          conflicts.push({
            teacherName: a.teacher?.fullname ?? "Teacher",
            day: capitalize(a.dayOfWeek.toLowerCase()),
            first: { classLabel: classLabel(groupIdOf(a)), time: `${a.slot.startTime}–${a.slot.endTime}` },
            second: { classLabel: classLabel(groupIdOf(b)), time: `${b.slot.startTime}–${b.slot.endTime}` },
          });
        }
      }
    }
    return conflicts;
  }
}

export const scheduleReportService = new ScheduleReportService();
