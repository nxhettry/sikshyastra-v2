"use client";

import { memo, useCallback } from "react";
import type { ScheduleReport, TeacherLoadRow } from "@/service/reports/api";
import { FlagLabel } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";
import { formatHours } from "../shared/report-format";

type ClassRow = ScheduleReport["classes"][number];

const busiest = (r: TeacherLoadRow) => (r.busiestDay ? `${r.busiestDay} (${r.busiestDayPeriods})` : "—");

const TEACHER_COLUMNS: DataColumn<TeacherLoadRow>[] = [
  {
    key: "name",
    label: "Teacher",
    render: (r) => <span className="font-medium text-gray-900 dark:text-gray-100">{r.name}</span>,
    sortValue: (r) => r.name,
  },
  { key: "periods", label: "Periods / week", numeric: true, render: (r) => r.periods, sortValue: (r) => r.periods },
  { key: "hours", label: "Hours / week", numeric: true, render: (r) => formatHours(r.minutes), sortValue: (r) => r.minutes },
  { key: "classes", label: "Classes", numeric: true, render: (r) => r.classes, sortValue: (r) => r.classes },
  { key: "subjects", label: "Subjects", numeric: true, render: (r) => r.subjects, sortValue: (r) => r.subjects },
  { key: "days", label: "Days teaching", numeric: true, render: (r) => r.daysTeaching, sortValue: (r) => r.daysTeaching },
  { key: "busiest", label: "Busiest day", render: busiest, sortValue: (r) => r.busiestDayPeriods },
];

const CLASS_COLUMNS: DataColumn<ClassRow>[] = [
  { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
  { key: "periods", label: "Periods / week", numeric: true, render: (r) => r.periods, sortValue: (r) => r.periods },
  { key: "hours", label: "Hours / week", numeric: true, render: (r) => `${r.hours} h`, sortValue: (r) => r.hours },
  { key: "subjects", label: "Subjects", numeric: true, render: (r) => r.subjects, sortValue: (r) => r.subjects },
  {
    key: "unstaffed",
    label: "Missing teacher or subject",
    numeric: true,
    render: (r) => (r.unstaffed > 0 ? <FlagLabel>{r.unstaffed}</FlagLabel> : "—"),
    sortValue: (r) => r.unstaffed,
  },
];

const teacherKey = (r: TeacherLoadRow) => r.teacherId;
const classKey = (r: ClassRow) => r.classId;

export const TeacherLoadTable = memo(function TeacherLoadTable({ rows, meta }: { rows: TeacherLoadRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Schedule Report - Teacher load",
      meta,
      head: ["Teacher", "Periods / week", "Hours / week", "Classes", "Subjects", "Days teaching", "Busiest day"],
      body: rows.map((r) => [r.name, r.periods, formatHours(r.minutes), r.classes, r.subjects, r.daysTeaching, busiest(r)]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption="Weekly periods from the routines in force today"
      buildTable={buildTable}
      columns={TEACHER_COLUMNS}
      rows={rows}
      rowKey={teacherKey}
      emptyText="No teacher is assigned to a period in this selection."
      maxHeightClass="max-h-[32rem]"
    />
  );
});

export const ClassScheduleTable = memo(function ClassScheduleTable({ rows, meta }: { rows: ClassRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Schedule Report - Classes",
      meta,
      head: ["Class", "Periods / week", "Hours / week", "Subjects", "Missing teacher or subject"],
      body: rows.map((r) => [r.classLabel, r.periods, `${r.hours} h`, r.subjects, r.unstaffed]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption="Periods without a teacher or subject are flagged"
      buildTable={buildTable}
      columns={CLASS_COLUMNS}
      rows={rows}
      rowKey={classKey}
      emptyText="No class has a routine in force."
    />
  );
});
