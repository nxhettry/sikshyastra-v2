"use client";

import { memo, useCallback, useMemo } from "react";
import type { ClassAttendanceRow, StaffAttendanceRow, StudentAttendanceRow } from "@/service/reports/api";
import { FlagLabel, Meter } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";
import { formatPct } from "../shared/report-format";

const isLow = (rate: number | null, threshold: number) => rate != null && rate < threshold;

const RateCell = ({ rate, threshold }: { rate: number | null; threshold: number }) =>
  isLow(rate, threshold) ? <FlagLabel>{formatPct(rate)}</FlagLabel> : <Meter value={rate} />;

const classKey = (row: ClassAttendanceRow) => row.classId ?? "unassigned";
const userKey = (row: { userId: string }) => row.userId;

export const ClassAttendanceTable = memo(function ClassAttendanceTable({
  rows,
  threshold,
  meta,
}: {
  rows: ClassAttendanceRow[];
  threshold: number;
  meta: string;
}) {
  const columns = useMemo<DataColumn<ClassAttendanceRow>[]>(
    () => [
      { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
      { key: "students", label: "Students", numeric: true, render: (r) => r.students, sortValue: (r) => r.students },
      { key: "rate", label: "Average", render: (r) => <RateCell rate={r.avgRate} threshold={threshold} />, sortValue: (r) => r.avgRate },
      { key: "absent", label: "Absent days", numeric: true, render: (r) => r.absentDays, sortValue: (r) => r.absentDays },
      { key: "low", label: `Below ${threshold}%`, numeric: true, render: (r) => r.low, sortValue: (r) => r.low },
    ],
    [threshold],
  );

  const buildTable = useCallback(
    () => ({
      heading: "Attendance Report - Classes",
      meta,
      head: ["Class", "Students", "Average attendance", "Absent days", `Below ${threshold}%`],
      body: rows.map((r) => [r.classLabel, r.students, formatPct(r.avgRate), r.absentDays, r.low]),
    }),
    [rows, meta, threshold],
  );

  return (
    <ReportTableSection
      caption="Attendance by class and section"
      buildTable={buildTable}
      columns={columns}
      rows={rows}
      rowKey={classKey}
      emptyText="No student attendance in this period."
    />
  );
});

export const LowAttendanceTable = memo(function LowAttendanceTable({
  rows,
  threshold,
  meta,
}: {
  rows: StudentAttendanceRow[];
  threshold: number;
  meta: string;
}) {
  const columns = useMemo<DataColumn<StudentAttendanceRow>[]>(
    () => [
      {
        key: "name",
        label: "Student",
        render: (r) => <span className="font-medium text-gray-900 dark:text-gray-100">{r.name}</span>,
        sortValue: (r) => r.name,
      },
      { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
      { key: "roll", label: "Roll", render: (r) => r.rollNumber ?? "—" },
      {
        key: "days",
        label: "Present / days",
        numeric: true,
        render: (r) => `${r.attended} / ${r.schoolDays}`,
        sortValue: (r) => r.attended,
      },
      { key: "absent", label: "Absent", numeric: true, render: (r) => r.absent, sortValue: (r) => r.absent },
      { key: "rate", label: "Rate", render: (r) => <RateCell rate={r.rate} threshold={threshold} />, sortValue: (r) => r.rate },
    ],
    [threshold],
  );

  const buildTable = useCallback(
    () => ({
      heading: `Attendance Report - Students below ${threshold}%`,
      meta,
      head: ["Student", "Class", "Roll", "Present days", "School days", "Absent", "Leave", "Rate"],
      body: rows.map((r) => [r.name, r.classLabel, r.rollNumber ?? "", r.attended, r.schoolDays, r.absent, r.leave, formatPct(r.rate)]),
    }),
    [rows, meta, threshold],
  );

  return (
    <ReportTableSection
      caption={`Students below ${threshold}% attendance, lowest first`}
      buildTable={buildTable}
      columns={columns}
      rows={rows}
      rowKey={userKey}
      emptyText={`Every student is at ${threshold}% or above.`}
      maxHeightClass="max-h-[28rem]"
    />
  );
});

export const StaffAttendanceTable = memo(function StaffAttendanceTable({
  rows,
  threshold,
  meta,
}: {
  rows: StaffAttendanceRow[];
  threshold: number;
  meta: string;
}) {
  const columns = useMemo<DataColumn<StaffAttendanceRow>[]>(
    () => [
      {
        key: "name",
        label: "Staff member",
        render: (r) => <span className="font-medium text-gray-900 dark:text-gray-100">{r.name}</span>,
        sortValue: (r) => r.name,
      },
      { key: "department", label: "Department", render: (r) => r.department, sortValue: (r) => r.department },
      {
        key: "days",
        label: "Present / days",
        numeric: true,
        render: (r) => `${r.attended} / ${r.schoolDays}`,
        sortValue: (r) => r.attended,
      },
      { key: "late", label: "Late", numeric: true, render: (r) => r.late, sortValue: (r) => r.late },
      { key: "leave", label: "Leave", numeric: true, render: (r) => r.leave, sortValue: (r) => r.leave },
      { key: "absent", label: "Absent", numeric: true, render: (r) => r.absent, sortValue: (r) => r.absent },
      { key: "rate", label: "Rate", render: (r) => <RateCell rate={r.rate} threshold={threshold} />, sortValue: (r) => r.rate },
    ],
    [threshold],
  );

  const buildTable = useCallback(
    () => ({
      heading: "Attendance Report - Staff",
      meta,
      head: ["Staff member", "Department", "Present days", "School days", "Late", "Leave", "Absent", "Needs review", "Rate"],
      body: rows.map((r) => [
        r.name,
        r.department,
        r.attended,
        r.schoolDays,
        r.late,
        r.leave,
        r.absent,
        r.needsReview,
        formatPct(r.rate),
      ]),
    }),
    [rows, meta],
  );

  return (
    <ReportTableSection
      caption="Lowest attendance first · click a column to sort"
      buildTable={buildTable}
      columns={columns}
      rows={rows}
      rowKey={userKey}
      emptyText="No staff attendance in this period."
      maxHeightClass="max-h-[32rem]"
    />
  );
});
