"use client";

import { memo, useCallback, useMemo } from "react";
import { Download, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useUnlinkedPeople } from "@/hooks/useAttendanceDevice";
import { attendanceDeviceApi, DevicePerson } from "@/service/attendance-device/api";
import { DataTablePagination } from "./DataTablePagination";
import { personPlace } from "./format";
import type { LinkDialogTarget } from "./LinkDialog";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue, scopeFromUrl, scopeToUrl } from "./PersonScopeFilters";
import { SearchInput } from "./SearchInput";
import { useUrlState } from "./useUrlState";

const UnlinkedRow = memo(function UnlinkedRow({
  person,
  canManage,
  onAssign,
}: {
  person: DevicePerson;
  canManage: boolean;
  onAssign: (person: DevicePerson) => void;
}) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="px-4 py-3">
        <PersonCell person={person} />
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
        {person.admissionNumber ?? person.username ?? "—"}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{personPlace(person)}</td>
      {canManage && (
        <td className="px-4 py-3 text-right">
          <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => onAssign(person)}>
            <Link2 className="h-3.5 w-3.5" /> Assign device ID
          </Button>
        </td>
      )}
    </tr>
  );
});

export function UnlinkedPeopleTab({
  canManage,
  onOpenLink,
}: {
  canManage: boolean;
  onOpenLink: (target: LinkDialogTarget) => void;
}) {
  const { get, set, page, pageSize } = useUrlState();
  const scope = useMemo(() => scopeFromUrl(get, "student"), [get]);
  const type = scope.type ?? "student";
  const scopeValue = useMemo(() => ({ ...scope, type }), [scope, type]);
  const search = get("q");
  const filters = useMemo(() => ({ ...scope, type, search: search || undefined }), [scope, type, search]);

  const { data, isLoading, isFetching, isError, error } = useUnlinkedPeople({ ...filters, page, pageSize });

  const setScope = useCallback((next: PersonScopeValue) => set(scopeToUrl({ ...next, type: next.type ?? "student" })), [set]);
  const setSearch = useCallback((q: string) => set({ q }), [set]);
  const setPage = useCallback((next: number) => set({ page: next }), [set]);
  const setPageSize = useCallback((size: number) => set({ size }), [set]);
  const assign = useCallback((person: DevicePerson) => onOpenLink({ mode: "link", person }), [onOpenLink]);

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-2 p-4 dark:border-gray-700 dark:bg-gray-800 lg:flex-row lg:flex-wrap lg:items-center">
        <PersonScopeFilters value={scopeValue} onChange={setScope} />
        <SearchInput value={search} onChange={setSearch} placeholder="Name, admission no., phone" className="lg:w-64" />
        <Button asChild variant="outline" className="gap-2 lg:ml-auto">
          <a href={attendanceDeviceApi.unlinkedUsersExportUrl(filters)} download>
            <Download className="h-4 w-4" /> Export list
          </a>
        </Button>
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
            Everyone here has a device ID.
          </p>
        ) : (
          <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
            <p className="border-b px-4 py-2 text-xs text-gray-500 dark:border-gray-700">
              These people have no device ID. Enroll them on the device, then assign the ID shown there.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <th className="px-4 py-3">Person</th>
                    <th className="px-4 py-3">{type === "student" ? "Admission no." : "Username"}</th>
                    <th className="px-4 py-3">{type === "student" ? "Class" : "Department / role"}</th>
                    {canManage && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {data.rows.map((person) => (
                    <UnlinkedRow key={person.id} person={person} canManage={canManage} onAssign={assign} />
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
