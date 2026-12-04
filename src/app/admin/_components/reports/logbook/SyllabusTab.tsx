"use client";

import { memo, useCallback } from "react";
import type { SyllabusCoverageRow } from "@/service/logbook/api";
import { Meter } from "../shared/charts";
import type { DataColumn } from "../shared/DataTable";
import { ReportTableSection } from "../shared/ReportTableSection";

const COLUMNS: DataColumn<SyllabusCoverageRow>[] = [
  {
    key: "class",
    label: "Class",
    render: (r) => <span className="text-gray-900 dark:text-gray-100">{r.classLabel}</span>,
    sortValue: (r) => r.classLabel,
  },
  { key: "subject", label: "Subject", render: (r) => r.subjectName, sortValue: (r) => r.subjectName },
  {
    key: "done",
    label: "Topics done",
    numeric: true,
    render: (r) => `${r.completedTopics} / ${r.totalTopics}`,
    sortValue: (r) => r.completedTopics,
  },
  { key: "progress", label: "In progress", numeric: true, render: (r) => r.inProgressTopics, sortValue: (r) => r.inProgressTopics },
  {
    key: "coverage",
    label: "Coverage",
    render: (r) => <Meter value={r.totalTopics ? r.coveragePct : null} />,
    sortValue: (r) => (r.totalTopics ? r.coveragePct : null),
  },
  { key: "entries", label: "Entries", numeric: true, render: (r) => r.entriesInRange, sortValue: (r) => r.entriesInRange },
];

export const SyllabusTab = memo(function SyllabusTab({ rows, meta }: { rows: SyllabusCoverageRow[]; meta: string }) {
  const buildTable = useCallback(
    () => ({
      heading: "Logbook Report - Syllabus Coverage",
      meta,
      head: ["Class", "Subject", "Topics", "Completed", "In progress", "Coverage", "Entries in period"],
      body: rows.map((r) => [
        r.classLabel,
        r.subjectName,
        r.totalTopics,
        r.completedTopics,
        r.inProgressTopics,
        `${r.coveragePct}%`,
        r.entriesInRange,
      ]),
    }),
    [rows, meta],
  );

  return (
    <ReportTableSection
      caption="Coverage is the share of syllabus topics teachers have marked complete (all time). Entries count this period only."
      buildTable={buildTable}
      columns={COLUMNS}
      rows={rows}
      rowKey={(r) => `${r.classId}-${r.subjectId}`}
      emptyText="No active syllabus matches this selection."
    />
  );
});
