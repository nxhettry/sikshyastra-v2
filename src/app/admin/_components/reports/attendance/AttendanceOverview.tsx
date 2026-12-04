"use client";

import { memo, useMemo } from "react";
import type {
  AttendanceGroupSummary,
  AttendanceReport,
  AttendanceStatusBreakdown,
  AttendanceTrendPoint,
} from "@/service/reports/api";
import { ChartCard, ColumnChart, SegmentBar, StatGrid, StatTile, tickEvery } from "../shared/charts";
import { formatDay, formatDayLong, formatPct } from "../shared/report-format";

const OFF_DAY_LABEL = { weekend: "Saturday", holiday: "Holiday", upcoming: "Upcoming" } as const;

interface AttendanceOverviewProps {
  noun: { one: string; many: string };
  summary: AttendanceGroupSummary;
  status: AttendanceStatusBreakdown;
  trend: AttendanceTrendPoint[];
  calendar: AttendanceReport["calendar"];
  threshold: number;
}

/** Headline tiles, status split and daily attendance rate for students or staff. */
export const AttendanceOverview = memo(function AttendanceOverview({
  noun,
  summary,
  status,
  trend,
  calendar,
  threshold,
}: AttendanceOverviewProps) {
  const segments = useMemo(
    () => [
      { key: "present", label: "Present", count: status.present, tone: "good" as const },
      { key: "late", label: "Late", count: status.late, tone: "warning" as const },
      { key: "halfday", label: "Half day", count: status.halfday, tone: "warning" as const },
      { key: "leave", label: "Leave", count: status.leave, tone: "neutral" as const },
      { key: "review", label: "Needs review", count: status.needsReview, tone: "neutral" as const },
      { key: "absent", label: "Absent / not marked", count: status.absent, tone: "critical" as const },
    ],
    [status],
  );

  const columns = useMemo(() => {
    const every = tickEvery(trend.length);
    return trend.map((point, index) => ({
      key: point.date,
      axisLabel: index % every === 0 ? formatDay(point.date) : "",
      value: point.rate,
      tooltip:
        point.kind === "school"
          ? `${formatDayLong(point.date)} · ${formatPct(point.rate)} (${point.attended} of ${point.counted} present)`
          : `${formatDayLong(point.date)} · ${OFF_DAY_LABEL[point.kind]}`,
    }));
  }, [trend]);

  return (
    <div className="space-y-4">
      <StatGrid>
        <StatTile
          label="Average attendance"
          value={formatPct(summary.avgRate)}
          sub="Present, late and half days over school days"
        />
        <StatTile label={noun.many} value={summary.members.toLocaleString()} sub="With at least one school day counted" />
        <StatTile
          label={`Below ${threshold}%`}
          value={summary.lowCount.toLocaleString()}
          sub={`${noun.many.toLowerCase()} who need follow-up`}
        />
        <StatTile
          label="School days"
          value={calendar.schoolDays.toLocaleString()}
          sub={`${calendar.holidays} holiday${calendar.holidays === 1 ? "" : "s"} and ${calendar.weekends} Saturday${calendar.weekends === 1 ? "" : "s"} excluded`}
        />
      </StatGrid>

      <ChartCard title="Attendance status" subtitle={`Every counted ${noun.one.toLowerCase()}-day in the period`}>
        <SegmentBar segments={segments} emptyText="No school days in this period yet." />
      </ChartCard>

      <ChartCard title="Daily attendance rate" subtitle="Saturdays, holidays and future days have no bar">
        <ColumnChart columns={columns} max={100} formatMax={(value) => `${value}%`} hint="Hover a day for details" />
      </ChartCard>
    </div>
  );
});
