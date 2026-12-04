"use client";

import { memo, useMemo } from "react";
import type { LogbookAnalytics } from "@/service/logbook/api";
import {
  ChartCard,
  ColumnChart,
  RankedBars,
  SegmentBar,
  StatGrid,
  StatTile,
  tickEvery,
} from "../shared/charts";
import { formatDay, formatDayLong, formatHours, formatPct, shareOf } from "../shared/report-format";

export const OverviewTab = memo(function OverviewTab({ data }: { data: LogbookAnalytics }) {
  const { summary } = data;

  const segments = useMemo(
    () => [
      { key: "approved", label: "Approved", count: summary.approved, tone: "good" as const },
      { key: "pending", label: "Pending review", count: summary.pending, tone: "warning" as const },
      { key: "rejected", label: "Rejected", count: summary.rejected, tone: "critical" as const },
    ],
    [summary.approved, summary.pending, summary.rejected],
  );

  const columns = useMemo(() => {
    const every = tickEvery(data.trend.length);
    return data.trend.map((point, index) => ({
      key: point.date,
      axisLabel: index % every === 0 ? formatDay(point.date) : "",
      value: point.entries,
      tooltip: `${formatDayLong(point.date)} · ${point.entries} ${point.entries === 1 ? "entry" : "entries"} · ${formatHours(point.minutes)}`,
    }));
  }, [data.trend]);

  return (
    <div className="space-y-4">
      <StatGrid>
        <StatTile
          label="Logbook entries"
          value={summary.totalEntries.toLocaleString()}
          sub={`${summary.activeTeachers} teachers · ${summary.classesCovered} classes`}
        />
        <StatTile
          label="Teaching time logged"
          value={formatHours(summary.totalMinutes)}
          sub={
            summary.totalEntries
              ? `${Math.round(summary.totalMinutes / summary.totalEntries)} min per entry on average`
              : undefined
          }
        />
        <StatTile
          label="Timetable compliance"
          value={formatPct(summary.compliancePct)}
          sub={`${summary.loggedPeriods} of ${summary.expectedPeriods} scheduled periods logged`}
        />
        <StatTile
          label="Late entries"
          value={`${shareOf(summary.lateEntries, summary.totalEntries)}%`}
          sub={`${summary.lateEntries} filed after the class day`}
        />
      </StatGrid>

      <ChartCard title="Review status" subtitle="Where this period's entries stand in coordinator review">
        <SegmentBar segments={segments} emptyText="No entries in this period." />
      </ChartCard>

      <ChartCard title="Entries per day" subtitle="Logbook entries by session date">
        <ColumnChart columns={columns} hint="Hover a day for details" />
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Teaching methodology" subtitle="Share of entries by method used">
          <RankedBars items={data.methodology} total={summary.totalEntries} emptyText="No entries in this period." />
        </ChartCard>
        <ChartCard title="Teaching media" subtitle="Share of entries by media used">
          <RankedBars items={data.media} total={summary.totalEntries} emptyText="No entries in this period." />
        </ChartCard>
      </div>
    </div>
  );
});
