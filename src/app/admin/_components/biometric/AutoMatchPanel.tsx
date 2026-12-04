"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useAutoMatch, useBulkDeviceLink } from "@/hooks/useAttendanceDevice";
import type { AutoMatchRow } from "@/service/attendance-device/api";
import { plural } from "./format";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue } from "./PersonScopeFilters";

const MatchRow = memo(function MatchRow({
  row,
  checked,
  onToggle,
}: {
  row: AutoMatchRow;
  checked: boolean;
  onToggle: (deviceUserId: string) => void;
}) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="px-4 py-2">
        <Checkbox checked={checked} onCheckedChange={() => onToggle(row.deviceUserId)} />
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-sm">
        <span className="font-semibold">#{row.deviceUserId}</span>
        <span className="ml-2 text-gray-600 dark:text-gray-300">{row.deviceName}</span>
      </td>
      <td className="px-4 py-2">
        <PersonCell person={row.user} />
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
        {row.unlinkedPunchCount.toLocaleString()}
      </td>
    </tr>
  );
});

/** Names on the device matched to unlinked people; nothing is linked until confirmed. */
export function AutoMatchPanel({ canManage }: { canManage: boolean }) {
  const [scope, setScope] = useState<PersonScopeValue>({ type: "student" });
  const [requested, setRequested] = useState(false);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());

  const { data: matches, isFetching } = useAutoMatch(scope, requested);
  const bulkLink = useBulkDeviceLink();

  const changeScope = useCallback((next: PersonScopeValue) => {
    setScope(next);
    setRequested(false);
    setUnchecked(new Set());
  }, []);

  const toggle = useCallback((deviceUserId: string) => {
    setUnchecked((prev) => {
      const next = new Set(prev);
      if (next.has(deviceUserId)) next.delete(deviceUserId);
      else next.add(deviceUserId);
      return next;
    });
  }, []);

  const selected = useMemo(() => (matches ?? []).filter((row) => !unchecked.has(row.deviceUserId)), [matches, unchecked]);
  const allChecked = Boolean(matches?.length) && unchecked.size === 0;

  const toggleAll = useCallback(() => {
    setUnchecked(allChecked ? new Set((matches ?? []).map((row) => row.deviceUserId)) : new Set());
  }, [allChecked, matches]);

  const linkSelected = useCallback(async () => {
    try {
      await bulkLink.mutateAsync({
        rows: selected.map((row) => ({ deviceUserId: row.deviceUserId, userId: row.user.id })),
        confirm: true,
      });
      setUnchecked(new Set());
    } catch {
      // Error already shown by the mutation.
    }
  }, [bulkLink, selected]);

  return (
    <Card className="space-y-4 p-4 dark:border-gray-700 dark:bg-gray-800">
      <div>
        <h3 className="font-semibold text-gray-900 dark:text-white">Auto-match by name</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Compares the names stored on the device with people who have no device ID. Only clear one-to-one matches are
          shown. Review them, untick any that are wrong, then link.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <PersonScopeFilters value={scope} onChange={changeScope} allowAllTypes />
        <Button variant="outline" className="gap-2" onClick={() => setRequested(true)} disabled={isFetching}>
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Find matches
        </Button>
      </div>

      {requested && !isFetching && matches && (
        matches.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No clear matches. The device may not have uploaded its user list yet, or names differ too much.
          </p>
        ) : (
          <>
            <div className="max-h-[60vh] overflow-auto rounded-md border dark:border-gray-700">
              <table className="w-full min-w-[560px]">
                <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-700">
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    <th className="w-10 px-4 py-2">
                      <Checkbox checked={allChecked} onCheckedChange={toggleAll} />
                    </th>
                    <th className="px-4 py-2">On device</th>
                    <th className="px-4 py-2">Matched person</th>
                    <th className="px-4 py-2">Punches</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {matches.map((row) => (
                    <MatchRow key={row.deviceUserId} row={row} checked={!unchecked.has(row.deviceUserId)} onToggle={toggle} />
                  ))}
                </tbody>
              </table>
            </div>
            {canManage && (
              <div className="flex justify-end">
                <Button className="gap-2" onClick={linkSelected} disabled={selected.length === 0 || bulkLink.isPending}>
                  {bulkLink.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Link {plural(selected.length, "match", "matches")}
                </Button>
              </div>
            )}
          </>
        )
      )}
    </Card>
  );
}
