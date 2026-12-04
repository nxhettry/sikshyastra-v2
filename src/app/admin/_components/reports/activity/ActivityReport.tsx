"use client";

import { memo, useMemo, useState } from "react";
import { useActivityReport } from "@/hooks/useReports";
import { USER_ROLES } from "@/lib/rbac/config";
import type { ActivityReport as ActivityData, ActivityReportFilters } from "@/service/reports/api";
import { ChartCard, ColumnChart, RankedBars, StatGrid, StatTile, tickEvery } from "../shared/charts";
import { ALL, FilterSelect, RangeFilter, ReportShell, filterValue, reportNotice } from "../shared/ReportShell";
import { useReportRange } from "../shared/useReportRange";
import { formatDay, formatDayLong, formatPct, formatRole } from "../shared/report-format";
import { InactiveUsersTable, RoleActivityTable, TopUsersTable } from "./ActivityTables";

const MAX_DAYS = 366;

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const ROLE_OPTIONS = USER_ROLES.map((role) => ({ id: role, label: formatRole(role) }));

const DEVICE_LABELS: Record<string, string> = {
  mobile: "Mobile",
  tablet: "Tablet",
  desktop: "Desktop",
  unknown: "Unknown",
};

const hourLabel = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

const ActivityOverview = memo(function ActivityOverview({ data, meta }: { data: ActivityData; meta: string }) {
  const { summary } = data;

  const dayColumns = useMemo(() => {
    const every = tickEvery(data.trend.length);
    return data.trend.map((point, index) => ({
      key: point.date,
      axisLabel: index % every === 0 ? formatDay(point.date) : "",
      value: point.logins,
      tooltip: `${formatDayLong(point.date)} · ${plural(point.logins, "login")} by ${plural(point.users, "user")}`,
    }));
  }, [data.trend]);

  const hourColumns = useMemo(
    () =>
      data.hours.map((point) => ({
        key: String(point.hour),
        axisLabel: point.hour % 3 === 0 ? hourLabel(point.hour) : "",
        value: point.count,
        tooltip: `${hourLabel(point.hour)}–${hourLabel((point.hour + 1) % 24)} · ${plural(point.count, "login")}`,
      })),
    [data.hours],
  );

  const devices = useMemo(
    () => data.devices.map((device) => ({ label: DEVICE_LABELS[device.label] ?? device.label, count: device.count })),
    [data.devices],
  );

  return (
    <div className="space-y-4">
      <StatGrid>
        <StatTile
          label="Logins"
          value={summary.logins.toLocaleString()}
          sub={summary.loginsPerActiveUser != null ? `${summary.loginsPerActiveUser} per active user` : undefined}
        />
        <StatTile
          label="Active users"
          value={summary.activeUsers.toLocaleString()}
          sub={`of ${summary.accounts.toLocaleString()} accounts`}
        />
        <StatTile label="Adoption" value={formatPct(summary.adoptionPct)} sub="Accounts that signed in at least once" />
        <StatTile label="On phone or tablet" value={formatPct(summary.mobileShare)} sub="Share of logins" />
      </StatGrid>

      <ChartCard title="Logins per day">
        <ColumnChart columns={dayColumns} hint="Hover a day for details" />
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Time of day" subtitle="Nepal time">
          <ColumnChart columns={hourColumns} hint="Hover an hour for details" />
        </ChartCard>
        <ChartCard title="Devices">
          <RankedBars items={devices} total={summary.logins} emptyText="No logins in this period." />
        </ChartCard>
      </div>

      <ChartCard title="By role">
        <RoleActivityTable rows={data.roles} meta={meta} />
      </ChartCard>
    </div>
  );
});

export function ActivityReport({ onBack }: { onBack: () => void }) {
  const range = useReportRange(30, MAX_DAYS);
  const [role, setRole] = useState(ALL);
  const [tab, setTab] = useState<TabId>("overview");

  const filters = useMemo<ActivityReportFilters | null>(
    () =>
      range.error ? null : { startDate: range.range.from, endDate: range.range.to, role: filterValue(role) },
    [range.error, range.range, role],
  );
  const { data, isLoading, isFetching, error } = useActivityReport(filters);

  const meta = useMemo(() => {
    const parts = [`${range.range.from} to ${range.range.to}`];
    if (role !== ALL) parts.push(`Role: ${formatRole(role)}`);
    return parts.join("  |  ");
  }, [range.range, role]);

  return (
    <ReportShell
      title="User Activity Report"
      description="Who signs in, when, and on what device"
      onBack={onBack}
      isFetching={isFetching}
      tabs={[...TABS]}
      activeTab={tab}
      onTabChange={setTab}
      isLoading={isLoading}
      notice={reportNotice({
        invalid: range.error,
        error,
        hasData: !!data,
        isLoading,
        failure: "Could not load the user activity report.",
      })}
      filters={
        <>
          <RangeFilter range={range} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FilterSelect value={role} onChange={setRole} allLabel="All roles" options={ROLE_OPTIONS} />
          </div>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {data.trackingSince
              ? `Logins are recorded from ${formatDayLong(data.trackingSince)}; earlier days show no activity.`
              : "No logins have been recorded yet. Sign-ins are tracked from now on."}
          </p>
          {tab === "overview" ? (
            <ActivityOverview data={data} meta={meta} />
          ) : (
            <>
              <ChartCard title="Most active users">
                <TopUsersTable rows={data.topUsers} meta={meta} />
              </ChartCard>
              <ChartCard title="Accounts that did not sign in">
                <InactiveUsersTable rows={data.inactive} total={data.inactiveTotal} meta={meta} />
              </ChartCard>
            </>
          )}
        </div>
      )}
    </ReportShell>
  );
}
