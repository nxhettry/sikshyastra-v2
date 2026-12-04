"use client";

import { memo, useCallback } from "react";
import type { TeacherLogbookStats } from "@/service/logbook/api";
import { Meter } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";
import { formatDay, formatHours, formatPct, shareOf } from "../shared/report-format";

const approvalPct = (t: TeacherLogbookStats) => shareOf(t.approved, t.entries);

const COLUMNS: DataColumn<TeacherLogbookStats>[] = [
  {
    key: "teacher",
    label: "Teacher",
    render: (t) => <span className="font-medium text-gray-900 dark:text-gray-100">{t.teacherName || "Unknown"}</span>,
    sortValue: (t) => t.teacherName,
  },
  { key: "entries", label: "Entries", numeric: true, render: (t) => t.entries, sortValue: (t) => t.entries },
  { key: "hours", label: "Hours", numeric: true, render: (t) => formatHours(t.minutes), sortValue: (t) => t.minutes },
  {
    key: "approved",
    label: "Approved",
    numeric: true,
    render: (t) => (
      <>
        {t.entries ? `${approvalPct(t)}%` : "—"}
        {t.rejected > 0 && <span className="ml-1 text-xs text-[#dc3c3d]">({t.rejected} rejected)</span>}
      </>
    ),
    sortValue: (t) => (t.entries ? approvalPct(t) : null),
  },
  { key: "late", label: "Late", numeric: true, render: (t) => t.late, sortValue: (t) => t.late },
  {
    key: "compliance",
    label: "Compliance",
    numeric: true,
    render: (t) => (
      <div className="flex justify-end">
        <Meter value={t.compliancePct} />
      </div>
    ),
    sortValue: (t) => t.compliancePct,
  },
  {
    key: "last",
    label: "Last entry",
    render: (t) => (t.lastEntryDate ? formatDay(t.lastEntryDate) : "—"),
    sortValue: (t) => t.lastEntryDate,
  },
];

export const TeachersTab = memo(function TeachersTab({ teachers, meta }: { teachers: TeacherLogbookStats[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Logbook Report - Teachers",
      meta,
      head: ["Teacher", "Entries", "Hours", "Approved", "Pending", "Rejected", "Late", "Scheduled", "Logged", "Compliance", "Last entry"],
      body: teachers.map((t) => [
        t.teacherName || "Unknown",
        t.entries,
        (t.minutes / 60).toFixed(1),
        t.approved,
        t.pending,
        t.rejected,
        t.late,
        t.expectedPeriods,
        t.loggedPeriods,
        formatPct(t.compliancePct),
        t.lastEntryDate ?? "—",
      ]),
    }),
    [teachers, meta],
  );

  return (
    <ReportTableSection
      caption={`${teachers.length} ${teachers.length === 1 ? "teacher" : "teachers"} · click a column to sort`}
      buildTable={buildTable}
      columns={COLUMNS}
      rows={teachers}
      rowKey={(t) => t.teacherId}
      emptyText="No teacher activity in this period."
      initialSort={{ key: "entries", desc: true }}
    />
  );
});
