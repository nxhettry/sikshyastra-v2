"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLinkGrid, useSaveLinkGrid } from "@/hooks/useAttendanceDevice";
import type { GridRow } from "@/service/attendance-device/api";
import { cn } from "@/lib/utils";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue } from "./PersonScopeFilters";
import { defaultReassign, ReassignChoice, ReassignValue, toReassignFrom } from "./ReassignChoice";

type Edits = Record<string, string>;

const GridRowView = memo(function GridRowView({
  row,
  value,
  conflict,
  onEdit,
}: {
  row: GridRow;
  value: string;
  conflict?: string;
  onEdit: (userId: string, value: string) => void;
}) {
  const changed = value !== (row.biometricId ?? "");
  return (
    <tr className={cn(conflict && "bg-amber-50 dark:bg-amber-950")}>
      <td className="whitespace-nowrap px-4 py-2 text-sm text-gray-500">{row.rollNumber ?? "—"}</td>
      <td className="px-4 py-2">
        <PersonCell person={row} />
        {conflict && (
          <p className="mt-1 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" /> {conflict}
          </p>
        )}
      </td>
      <td className="px-4 py-2">
        <Input
          value={value}
          onChange={(event) => onEdit(row.id, event.target.value.trim())}
          placeholder="—"
          inputMode="numeric"
          maxLength={32}
          className={cn("h-8 w-28", changed && "border-blue-500 ring-1 ring-blue-500")}
        />
      </td>
      <td className="px-4 py-2 text-xs text-gray-500">{row.deviceName ?? ""}</td>
    </tr>
  );
});

/** Every student of a section with an editable device ID; saved all at once. */
export function SectionGridPanel({ canManage }: { canManage: boolean }) {
  const [scope, setScope] = useState<PersonScopeValue>({ type: "student" });
  const [edits, setEdits] = useState<Edits>({});
  const [conflicts, setConflicts] = useState<Record<string, string>>({});
  const [reassign, setReassign] = useState<ReassignValue>(defaultReassign);

  const gridScope = useMemo(() => ({ classId: scope.classId, sectionId: scope.sectionId }), [scope.classId, scope.sectionId]);
  const { data: rows, isLoading, isFetching } = useLinkGrid(gridScope);
  const saveGrid = useSaveLinkGrid();

  const changeScope = useCallback((next: PersonScopeValue) => {
    setScope({ ...next, type: "student" });
    setEdits({});
    setConflicts({});
  }, []);

  const onEdit = useCallback((userId: string, value: string) => {
    setEdits((prev) => ({ ...prev, [userId]: value }));
    setConflicts((prev) => {
      if (!(userId in prev)) return prev;
      const next = { ...prev };
      delete next[userId];
      return next;
    });
  }, []);

  const changes = useMemo(
    () =>
      (rows ?? [])
        .filter((row) => row.id in edits && edits[row.id] !== (row.biometricId ?? ""))
        .map((row) => ({ userId: row.id, deviceUserId: edits[row.id] || null })),
    [edits, rows]
  );
  const movesIds = useMemo(() => {
    const held = new Set((rows ?? []).map((row) => row.biometricId).filter(Boolean));
    return changes.some((change) => change.deviceUserId && held.has(change.deviceUserId));
  }, [changes, rows]);

  const save = useCallback(async () => {
    const payload = { rows: changes, reassignFrom: toReassignFrom(reassign) };
    try {
      const preview = await saveGrid.mutateAsync({ ...payload, confirm: false });
      if (preview.conflicts.length > 0) {
        setConflicts(Object.fromEntries(preview.conflicts.map((conflict) => [conflict.userId, conflict.message])));
        return;
      }
      await saveGrid.mutateAsync({ ...payload, confirm: true });
      setEdits({});
      setConflicts({});
    } catch {
      // Error already shown by the mutation.
    }
  }, [changes, reassign, saveGrid]);

  const reset = useCallback(() => {
    setEdits({});
    setConflicts({});
  }, []);

  const conflictCount = Object.keys(conflicts).length;

  return (
    <Card className="space-y-4 p-4 dark:border-gray-700 dark:bg-gray-800">
      <div>
        <h3 className="font-semibold text-gray-900 dark:text-white">Section grid</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Pick a class and section, type each student's device ID, then save once. Clearing a box unlinks that student.
        </p>
      </div>
      <PersonScopeFilters value={scope} onChange={changeScope} showType={false} />

      {!gridScope.classId ? (
        <p className="py-6 text-center text-sm text-gray-500">Choose a class to start.</p>
      ) : isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : !rows || rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">No active students here.</p>
      ) : (
        <>
          <div className={cn("max-h-[60vh] overflow-auto rounded-md border dark:border-gray-700", isFetching && "opacity-60")}>
            <table className="w-full min-w-[560px]">
              <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-700">
                <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                  <th className="px-4 py-2">Roll</th>
                  <th className="px-4 py-2">Student</th>
                  <th className="px-4 py-2">Device ID</th>
                  <th className="px-4 py-2">Name on device</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {rows.map((row) => (
                  <GridRowView
                    key={row.id}
                    row={row}
                    value={edits[row.id] ?? row.biometricId ?? ""}
                    conflict={conflicts[row.id]}
                    onEdit={onEdit}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {movesIds && <ReassignChoice value={reassign} onChange={setReassign} />}

          {conflictCount > 0 && (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Nothing was saved. Fix the {conflictCount} highlighted row{conflictCount === 1 ? "" : "s"} and save again.
            </p>
          )}

          {canManage && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span className="mr-auto text-sm text-gray-600 dark:text-gray-400">
                {changes.length} unsaved change{changes.length === 1 ? "" : "s"}
              </span>
              <Button variant="outline" className="gap-2" onClick={reset} disabled={changes.length === 0 || saveGrid.isPending}>
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
              <Button className="gap-2" onClick={save} disabled={changes.length === 0 || saveGrid.isPending}>
                {saveGrid.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save all
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
