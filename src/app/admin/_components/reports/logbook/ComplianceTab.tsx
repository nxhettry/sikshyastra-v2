"use client";

import { memo, useCallback, useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import type { LogbookAnalytics } from "@/service/logbook/api";
import { ExportButtons } from "../shared/ExportButtons";
import { ChartCard, Meter } from "../shared/charts";
import { formatDayLong, formatPct } from "../shared/report-format";

export const ComplianceTab = memo(function ComplianceTab({
  data,
  meta,
}: {
  data: LogbookAnalytics;
  meta: string;
}) {
  const { summary } = data;

  // Lowest compliance first — the teachers who most need a follow-up.
  const scheduled = useMemo(
    () =>
      data.teachers
        .filter((t) => t.expectedPeriods > 0)
        .sort((a, b) => (a.compliancePct ?? 0) - (b.compliancePct ?? 0)),
    [data.teachers]
  );

  const buildTable = useCallback(
    () => ({
      heading: "Logbook Report - Missing Entries",
      meta,
      head: ["Date", "Teacher", "Class", "Subject", "Period"],
      body: data.missed.map((m) => [
        m.date,
        m.teacherName || "Unknown",
        m.classLabel,
        m.subjectName,
        `${m.startTime} - ${m.endTime}`,
      ]),
    }),
    [data.missed, meta]
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Compares the class routine with submitted logbooks up to {formatDayLong(summary.complianceThrough)}.
        Holidays on the school calendar are not counted as scheduled.
      </p>

      <ChartCard
        title="Compliance by teacher"
        subtitle={`${formatPct(summary.compliancePct)} overall · ${summary.loggedPeriods} of ${summary.expectedPeriods} periods logged`}
      >
        {scheduled.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No routine periods are scheduled for this selection.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-xs text-gray-500">
                  <th className="py-2 text-left font-medium">Teacher</th>
                  <th className="py-2 text-right font-medium">Scheduled</th>
                  <th className="py-2 text-right font-medium">Logged</th>
                  <th className="py-2 text-right font-medium">Missing</th>
                  <th className="py-2 pl-4 text-left font-medium">Compliance</th>
                </tr>
              </thead>
              <tbody>
                {scheduled.map((t) => (
                  <tr key={t.teacherId} className="border-b border-gray-50 dark:border-gray-800 last:border-0">
                    <td className="py-2 font-medium text-gray-900 dark:text-gray-100">{t.teacherName || "Unknown"}</td>
                    <td className="py-2 text-right tabular-nums">{t.expectedPeriods}</td>
                    <td className="py-2 text-right tabular-nums">{t.loggedPeriods}</td>
                    <td className="py-2 text-right tabular-nums">{t.expectedPeriods - t.loggedPeriods}</td>
                    <td className="py-2 pl-4">
                      <Meter value={t.compliancePct} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Missing logbook entries"
        subtitle={
          data.missedTotal > data.missed.length
            ? `Most recent ${data.missed.length} of ${data.missedTotal} scheduled periods with no entry`
            : `${data.missedTotal} scheduled ${data.missedTotal === 1 ? "period" : "periods"} with no entry`
        }
      >
        <div className="mb-3 flex justify-end">
          <ExportButtons buildTable={buildTable} disabled={data.missed.length === 0} />
        </div>
        {data.missed.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Every scheduled period has a logbook entry.</p>
        ) : (
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white dark:bg-gray-900">
                <tr className="border-b border-gray-100 dark:border-gray-800 text-xs text-gray-500">
                  <th className="py-2 text-left font-medium">Date</th>
                  <th className="py-2 text-left font-medium">Teacher</th>
                  <th className="py-2 text-left font-medium">Class</th>
                  <th className="py-2 text-left font-medium">Subject</th>
                  <th className="py-2 text-left font-medium">Period</th>
                </tr>
              </thead>
              <tbody>
                {data.missed.map((m) => (
                  <tr
                    key={`${m.date}-${m.teacherId}-${m.startTime}`}
                    className="border-b border-gray-50 dark:border-gray-800 last:border-0"
                  >
                    <td className="py-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-[#c98a00] dark:text-[#fbb315]" />
                        {formatDayLong(m.date)}
                      </span>
                    </td>
                    <td className="py-2">{m.teacherName || "Unknown"}</td>
                    <td className="py-2">{m.classLabel}</td>
                    <td className="py-2">{m.subjectName}</td>
                    <td className="py-2 whitespace-nowrap tabular-nums">
                      {m.startTime} – {m.endTime}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  );
});
