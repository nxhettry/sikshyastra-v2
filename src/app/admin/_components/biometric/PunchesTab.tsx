"use client";

import { memo, useCallback, useMemo } from "react";
import { AlertTriangle, Download, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DualDateRangeInput } from "@/components/DualDateRangeInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDevicePunches, useDeviceSummary } from "@/hooks/useAttendanceDevice";
import { attendanceDeviceApi, LinkedFilter, PunchFilters, PunchRow } from "@/service/attendance-device/api";
import { DataTablePagination } from "./DataTablePagination";
import {
  formatPunchDate,
  formatTime,
  monthStart,
  punchStateLabel,
  verifyLabel,
  weekStart,
} from "./format";
import { useCalendarSystem } from "@/hooks/useCalendarSystem";
import { addDays, type CalendarSystem, type DayKey, todayKey } from "@/lib/calendar";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue, scopeFromUrl, scopeToUrl } from "./PersonScopeFilters";
import { SearchInput } from "./SearchInput";
import { useUrlState } from "./useUrlState";
import type { LinkDialogTarget } from "./LinkDialog";

const ALL = "__all__";

const QUICK_RANGES: ReadonlyArray<{ label: string; range: (today: DayKey, system: CalendarSystem) => [DayKey, DayKey] }> = [
  { label: "Today", range: (today) => [today, today] },
  { label: "Yesterday", range: (today) => [addDays(today, -1), addDays(today, -1)] },
  { label: "This week", range: (today) => [weekStart(today), today] },
  { label: "This month", range: (today, system) => [monthStart(system, today), today] },
];

const SKEW_WARNING_MS = 60_000;

const PunchTableRow = memo(function PunchTableRow({
  row,
  system,
  canManage,
  onLink,
}: {
  row: PunchRow;
  system: CalendarSystem;
  canManage: boolean;
  onLink: (row: PunchRow) => void;
}) {
  const corrected = row.clockSkewMs !== null && Math.abs(row.clockSkewMs) >= SKEW_WARNING_MS;
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="whitespace-nowrap px-4 py-3 text-sm">
        <p className="font-medium text-gray-900 dark:text-white">
          {formatTime(row.timestamp)}
          {corrected && (
            <span title={`Device clock was wrong. Device stamped ${formatPunchDate(system, row.deviceTime)} ${formatTime(row.deviceTime)}.`}>
              <AlertTriangle className="ml-1 inline h-3.5 w-3.5 text-amber-500" />
            </span>
          )}
        </p>
        <p className="text-xs text-gray-500">{formatPunchDate(system, row.timestamp)}</p>
      </td>
      <td className="px-4 py-3">
        {row.user ? (
          <PersonCell person={row.user} />
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm text-amber-700 dark:text-amber-400">
              Unlinked #{row.deviceUserId}
              {row.deviceName && ` (${row.deviceName})`}
            </span>
            {canManage && (
              <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onLink(row)}>
                <Link2 className="h-3.5 w-3.5" /> Link
              </Button>
            )}
          </div>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">#{row.deviceUserId}</td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{verifyLabel(row.verifyType)}</td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{punchStateLabel(row.punchState)}</td>
      <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">{row.deviceSerial ?? "—"}</td>
    </tr>
  );
});

export function PunchesTab({
  canManage,
  onOpenLink,
}: {
  canManage: boolean;
  onOpenLink: (target: LinkDialogTarget) => void;
}) {
  const { get, set, page, pageSize } = useUrlState();
  const today = todayKey();
  const system = useCalendarSystem();
  const { data: summary } = useDeviceSummary();

  const scope = useMemo(() => scopeFromUrl(get), [get]);
  const filters = useMemo<PunchFilters>(
    () => ({
      from: get("from", today),
      to: get("to", today),
      linked: (get("linked") as LinkedFilter) || "all",
      deviceSerial: get("device") || undefined,
      search: get("q") || undefined,
      ...scope,
    }),
    [get, scope, today]
  );

  const { data, isLoading, isFetching, isError, error } = useDevicePunches({ ...filters, page, pageSize });

  const setScope = useCallback((scope: PersonScopeValue) => set(scopeToUrl(scope)), [set]);
  const setSearch = useCallback((q: string) => set({ q }), [set]);
  const setPage = useCallback((next: number) => set({ page: next }), [set]);
  const setPageSize = useCallback((size: number) => set({ size }), [set]);

  const openLink = useCallback(
    (row: PunchRow) =>
      onOpenLink({
        mode: "link",
        device: { deviceUserId: row.deviceUserId, deviceName: row.deviceName, unlinkedPunchCount: null },
      }),
    [onOpenLink]
  );

  const exportHref = attendanceDeviceApi.punchesExportUrl(filters);

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-wrap items-end gap-3">
          <DualDateRangeInput
            from={filters.from}
            to={filters.to}
            onChangeFrom={(from) => set({ from })}
            onChangeTo={(to) => set({ to })}
          />
          <div className="flex flex-wrap gap-1">
            {QUICK_RANGES.map((quick) => {
              const [from, to] = quick.range(today, system);
              const active = filters.from === from && filters.to === to;
              return (
                <Button
                  key={quick.label}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => set({ from, to })}
                >
                  {quick.label}
                </Button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <SearchInput value={filters.search ?? ""} onChange={setSearch} placeholder="Name or device ID" className="lg:w-64" />
          <Select value={filters.linked} onValueChange={(linked) => set({ linked: linked === "all" ? undefined : linked })}>
            <SelectTrigger className="w-full lg:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All punches</SelectItem>
              <SelectItem value="linked">Linked</SelectItem>
              <SelectItem value="unlinked">Unlinked</SelectItem>
            </SelectContent>
          </Select>
          {(summary?.devices.length ?? 0) > 1 && (
            <Select value={filters.deviceSerial ?? ALL} onValueChange={(device) => set({ device: device === ALL ? undefined : device })}>
              <SelectTrigger className="w-full lg:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All devices</SelectItem>
                {summary?.devices.map((device) => (
                  <SelectItem key={device.deviceSerial} value={device.deviceSerial}>
                    {device.deviceSerial}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <PersonScopeFilters value={scope} onChange={setScope} allowAllTypes />
          <Button asChild variant="outline" className="gap-2 lg:ml-auto">
            <a href={exportHref} download>
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden dark:border-gray-700 dark:bg-gray-800">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : isError ? (
          <p className="py-12 text-center text-sm text-red-600">{(error as Error).message}</p>
        ) : !data || data.rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-600 dark:text-gray-400">
            {summary && !summary.lastSyncAt
              ? "No punches yet. Check the agent on the school PC."
              : "No punches match these filters."}
          </p>
        ) : (
          <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Person</th>
                    <th className="px-4 py-3">Device ID</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Key</th>
                    <th className="px-4 py-3">Device</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {data.rows.map((row) => (
                    <PunchTableRow key={row.id} row={row} system={system} canManage={canManage} onLink={openLink} />
                  ))}
                </tbody>
              </table>
            </div>
            <DataTablePagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
