"use client";

import { memo, useCallback, useMemo } from "react";
import { ArrowRightLeft, Link2, Loader2, Pencil, Sparkles, Unlink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateDeviceLink, useDeviceIds } from "@/hooks/useAttendanceDevice";
import { useCalendarSystem } from "@/hooks/useCalendarSystem";
import type { DeviceIdRow, DevicePerson, LinkedFilter } from "@/service/attendance-device/api";
import { DataTablePagination } from "./DataTablePagination";
import { formatDateTime, plural } from "./format";
import type { LinkDialogTarget } from "./LinkDialog";
import { PersonCell } from "./PersonCell";
import { SearchInput } from "./SearchInput";
import { useUrlState } from "./useUrlState";

interface RowActions {
  canManage: boolean;
  onOpenLink: (target: LinkDialogTarget) => void;
  onUnlink: (person: DevicePerson) => void;
  onQuickLink: (row: DeviceIdRow) => void;
  quickLinkingId: string | null;
}

const DeviceIdTableRow = memo(function DeviceIdTableRow({
  row,
  canManage,
  onOpenLink,
  onUnlink,
  onQuickLink,
  quickLinkingId,
}: RowActions & { row: DeviceIdRow }) {
  const system = useCalendarSystem();
  const person = row.linkedUser;
  const suggestion = row.suggestedUser;
  return (
    <tr className="align-top hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white">#{row.deviceUserId}</td>
      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
        {row.deviceName ?? <span className="text-gray-400">—</span>}
        {row.devices.length > 1 && <p className="text-xs text-gray-500">{row.devices.length} devices</p>}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
        {row.punchCount.toLocaleString()}
        {row.unlinkedPunchCount > 0 && person === null && (
          <p className="text-xs text-amber-600">{plural(row.unlinkedPunchCount, "unlinked")}</p>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">{formatDateTime(system, row.lastPunchAt)}</td>
      <td className="px-4 py-3">
        {person ? (
          <PersonCell person={person} />
        ) : suggestion ? (
          <div className="space-y-1">
            <Badge variant="outline" className="gap-1 border-blue-200 text-blue-700 dark:border-blue-800 dark:text-blue-300">
              <Sparkles className="h-3 w-3" /> Suggested
            </Badge>
            <PersonCell person={suggestion} />
          </div>
        ) : (
          <span className="text-sm text-amber-700 dark:text-amber-400">Not linked</span>
        )}
      </td>
      {canManage && (
        <td className="px-4 py-3">
          <div className="flex flex-wrap justify-end gap-1">
            {person ? (
              <>
                <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => onOpenLink({ mode: "change", person })}>
                  <Pencil className="h-3.5 w-3.5" /> Change
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => onOpenLink({ mode: "move", person })}>
                  <ArrowRightLeft className="h-3.5 w-3.5" /> Move
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1 text-red-600" onClick={() => onUnlink(person)}>
                  <Unlink className="h-3.5 w-3.5" /> Unlink
                </Button>
              </>
            ) : (
              <>
                {suggestion && (
                  <Button
                    size="sm"
                    className="h-8 gap-1"
                    disabled={quickLinkingId === row.deviceUserId}
                    onClick={() => onQuickLink(row)}
                  >
                    {quickLinkingId === row.deviceUserId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    Link to {suggestion.fullname.split(" ")[0]}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1"
                  onClick={() =>
                    onOpenLink({
                      mode: "link",
                      device: {
                        deviceUserId: row.deviceUserId,
                        deviceName: row.deviceName,
                        unlinkedPunchCount: row.unlinkedPunchCount,
                      },
                    })
                  }
                >
                  <Link2 className="h-3.5 w-3.5" /> {suggestion ? "Someone else" : "Link"}
                </Button>
              </>
            )}
          </div>
        </td>
      )}
    </tr>
  );
});

export function DeviceIdsTab({
  canManage,
  onOpenLink,
  onUnlink,
}: {
  canManage: boolean;
  onOpenLink: (target: LinkDialogTarget) => void;
  onUnlink: (person: DevicePerson) => void;
}) {
  const { get, set, page, pageSize } = useUrlState();
  const filters = useMemo(
    () => ({ linked: (get("linked") as LinkedFilter) || "all", search: get("q") || undefined }),
    [get]
  );
  const { data, isLoading, isFetching, isError, error } = useDeviceIds({ ...filters, page, pageSize });
  const { mutate: createLink, isPending: isLinking, variables: linkingVars } = useCreateDeviceLink();
  const quickLinkingId = isLinking ? linkingVars?.deviceUserId ?? null : null;

  const setSearch = useCallback((q: string) => set({ q }), [set]);
  const setPage = useCallback((next: number) => set({ page: next }), [set]);
  const setPageSize = useCallback((size: number) => set({ size }), [set]);
  const quickLink = useCallback(
    (row: DeviceIdRow) => {
      if (row.suggestedUser) createLink({ deviceUserId: row.deviceUserId, userId: row.suggestedUser.id });
    },
    [createLink]
  );

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-2 p-4 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center">
        <SearchInput value={filters.search ?? ""} onChange={setSearch} placeholder="Device ID, name on device or person" className="sm:w-72" />
        <Select value={filters.linked} onValueChange={(linked) => set({ linked: linked === "all" ? undefined : linked })}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All IDs</SelectItem>
            <SelectItem value="linked">Linked</SelectItem>
            <SelectItem value="unlinked">Not linked</SelectItem>
          </SelectContent>
        </Select>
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
            {filters.search || filters.linked !== "all"
              ? "No device IDs match these filters."
              : "No device IDs yet. They appear once the agent uploads punches or the device's user list."}
          </p>
        ) : (
          <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px]">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <th className="px-4 py-3">Device ID</th>
                    <th className="px-4 py-3">Name on device</th>
                    <th className="px-4 py-3">Punches</th>
                    <th className="px-4 py-3">Last punch</th>
                    <th className="px-4 py-3">Linked person</th>
                    {canManage && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {data.rows.map((row) => (
                    <DeviceIdTableRow
                      key={row.deviceUserId}
                      row={row}
                      canManage={canManage}
                      onOpenLink={onOpenLink}
                      onUnlink={onUnlink}
                      onQuickLink={quickLink}
                      quickLinkingId={quickLinkingId}
                    />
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
