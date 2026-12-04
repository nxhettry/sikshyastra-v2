"use client";

import { memo, useCallback } from "react";
import type { PerformanceReport, PerformanceStudentRow } from "@/service/reports/api";
import { FlagLabel, Meter } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";
import { formatPct } from "../shared/report-format";

type ClassRow = PerformanceReport["classes"][number];
type SubjectRow = PerformanceReport["subjects"][number];

const pct = (value: number | null) => formatPct(value);

const CLASS_COLUMNS: DataColumn<ClassRow>[] = [
  { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
  { key: "students", label: "Students", numeric: true, render: (r) => r.students, sortValue: (r) => r.students },
  { key: "avg", label: "Average", render: (r) => <Meter value={r.avgPct} />, sortValue: (r) => r.avgPct },
  { key: "pass", label: "Pass rate", numeric: true, render: (r) => pct(r.passRate), sortValue: (r) => r.passRate },
  { key: "high", label: "Highest", numeric: true, render: (r) => pct(r.highest), sortValue: (r) => r.highest },
  { key: "low", label: "Lowest", numeric: true, render: (r) => pct(r.lowest), sortValue: (r) => r.lowest },
  {
    key: "top",
    label: "Top student",
    render: (r) => (r.topStudent ? `${r.topStudent.name} (${pct(r.topStudent.pct)})` : "—"),
  },
];

const SUBJECT_COLUMNS: DataColumn<SubjectRow>[] = [
  { key: "subject", label: "Subject", render: (r) => r.subjectName, sortValue: (r) => r.subjectName },
  { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
  { key: "students", label: "Sat", numeric: true, render: (r) => r.students, sortValue: (r) => r.students },
  { key: "avg", label: "Average", render: (r) => <Meter value={r.avgPct} />, sortValue: (r) => r.avgPct },
  {
    key: "pass",
    label: "Pass rate",
    numeric: true,
    render: (r) => (r.passRate != null && r.passRate < 60 ? <FlagLabel>{pct(r.passRate)}</FlagLabel> : pct(r.passRate)),
    sortValue: (r) => r.passRate,
  },
  { key: "high", label: "Highest", numeric: true, render: (r) => pct(r.highest), sortValue: (r) => r.highest },
  { key: "low", label: "Lowest", numeric: true, render: (r) => pct(r.lowest), sortValue: (r) => r.lowest },
];

const AT_RISK_COLUMNS: DataColumn<PerformanceStudentRow>[] = [
  {
    key: "name",
    label: "Student",
    render: (r) => <span className="font-medium text-gray-900 dark:text-gray-100">{r.name}</span>,
    sortValue: (r) => r.name,
  },
  { key: "class", label: "Class", render: (r) => r.classLabel, sortValue: (r) => r.classLabel },
  { key: "pct", label: "Overall", numeric: true, render: (r) => pct(r.pct), sortValue: (r) => r.pct },
  {
    key: "failed",
    label: "Failed subjects",
    render: (r) => (r.failedSubjects.length ? <FlagLabel tone="critical">{r.failedSubjects.join(", ")}</FlagLabel> : "—"),
    sortValue: (r) => r.failedSubjects.length,
  },
  { key: "absent", label: "Absent in", numeric: true, render: (r) => r.absentSubjects || "—", sortValue: (r) => r.absentSubjects },
];

const classKey = (r: ClassRow) => r.classSectionId;
const subjectKey = (r: SubjectRow) => `${r.subjectId}-${r.classLabel}`;
const studentKey = (r: PerformanceStudentRow) => r.studentId;

export const ClassPerformanceTable = memo(function ClassPerformanceTable({ rows, meta }: { rows: ClassRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Performance Report - Classes",
      meta,
      head: ["Class", "Students", "Average %", "Pass rate", "Highest", "Lowest", "Top student"],
      body: rows.map((r) => [
        r.classLabel,
        r.students,
        pct(r.avgPct),
        pct(r.passRate),
        pct(r.highest),
        pct(r.lowest),
        r.topStudent ? `${r.topStudent.name} (${pct(r.topStudent.pct)})` : "",
      ]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption="Overall percentage per student, averaged by class"
      buildTable={buildTable}
      columns={CLASS_COLUMNS}
      rows={rows}
      rowKey={classKey}
      emptyText="No results for this selection."
    />
  );
});

export const SubjectPerformanceTable = memo(function SubjectPerformanceTable({ rows, meta }: { rows: SubjectRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Performance Report - Subjects",
      meta,
      head: ["Subject", "Class", "Sat", "Average %", "Pass rate", "Highest", "Lowest"],
      body: rows.map((r) => [r.subjectName, r.classLabel, r.students, pct(r.avgPct), pct(r.passRate), pct(r.highest), pct(r.lowest)]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption="Weakest subjects first · pass rates under 60% are flagged"
      buildTable={buildTable}
      columns={SUBJECT_COLUMNS}
      rows={rows}
      rowKey={subjectKey}
      emptyText="No results for this selection."
    />
  );
});

export const AtRiskTable = memo(function AtRiskTable({
  rows,
  total,
  meta,
}: {
  rows: PerformanceStudentRow[];
  total: number;
  meta: string;
}) {
  const buildTable = useCallback(
    () => ({
      heading: "Performance Report - Students who did not pass",
      meta,
      head: ["Student", "Class", "Overall %", "Failed subjects", "Absent subjects"],
      body: rows.map((r) => [r.name, r.classLabel, pct(r.pct), r.failedSubjects.join(", "), r.absentSubjects]),
    }),
    [rows, meta],
  );
  return (
    <ReportTableSection
      caption={
        total > rows.length
          ? `Showing ${rows.length} of ${total} students who failed or missed a subject`
          : `${total} ${total === 1 ? "student" : "students"} failed or missed a subject`
      }
      buildTable={buildTable}
      columns={AT_RISK_COLUMNS}
      rows={rows}
      rowKey={studentKey}
      emptyText="Every student passed every subject."
      maxHeightClass="max-h-[32rem]"
    />
  );
});
