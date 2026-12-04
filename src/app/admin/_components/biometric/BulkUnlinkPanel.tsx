"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2, Unlink } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useBulkDeviceUnlink } from "@/hooks/useAttendanceDevice";
import type { DevicePerson } from "@/service/attendance-device/api";
import { plural } from "./format";
import { PersonCell } from "./PersonCell";
import { PersonScopeFilters, PersonScopeValue } from "./PersonScopeFilters";

const PersonRow = memo(function PersonRow({
  person,
  checked,
  onToggle,
}: {
  person: DevicePerson;
  checked: boolean;
  onToggle: (userId: string) => void;
}) {
  return (
    <tr>
      <td className="px-4 py-2">
        <Checkbox checked={checked} onCheckedChange={() => onToggle(person.id)} />
      </td>
      <td className="px-4 py-2">
        <PersonCell person={person} />
      </td>
      <td className="px-4 py-2 text-sm font-semibold">#{person.biometricId}</td>
    </tr>
  );
});

/** Unlinks everyone in a class, section, department or type, minus anyone unticked. */
export function BulkUnlinkPanel() {
  const [scope, setScope] = useState<PersonScopeValue>({ type: "student" });
  const [people, setPeople] = useState<DevicePerson[] | null>(null);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const bulkUnlink = useBulkDeviceUnlink();

  const changeScope = useCallback((next: PersonScopeValue) => {
    setScope(next);
    setPeople(null);
    setUnchecked(new Set());
  }, []);

  const preview = useCallback(async () => {
    try {
      const result = await bulkUnlink.mutateAsync({ ...scope, confirm: false });
      setPeople(result.people);
      setUnchecked(new Set());
    } catch {
      // Error already shown by the mutation.
    }
  }, [bulkUnlink, scope]);

  const toggle = useCallback((userId: string) => {
    setUnchecked((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }, []);

  const selectedIds = useMemo(
    () => (people ?? []).filter((person) => !unchecked.has(person.id)).map((person) => person.id),
    [people, unchecked]
  );

  const apply = useCallback(async () => {
    try {
      await bulkUnlink.mutateAsync({ userIds: selectedIds, confirm: true });
      setPeople(null);
      setConfirming(false);
    } catch {
      setConfirming(false);
    }
  }, [bulkUnlink, selectedIds]);

  return (
    <Card className="space-y-4 p-4 dark:border-gray-700 dark:bg-gray-800">
      <div>
        <h3 className="font-semibold text-gray-900 dark:text-white">Bulk unlink</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          For example at the end of the year, before device IDs are given to new students. Punches become unlinked; nothing
          is deleted.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <PersonScopeFilters value={scope} onChange={changeScope} />
        <Button variant="outline" onClick={preview} disabled={bulkUnlink.isPending}>
          {bulkUnlink.isPending && !confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Show linked people
        </Button>
      </div>

      {people && (
        people.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No one here has a device ID.</p>
        ) : (
          <>
            <div className="max-h-[50vh] overflow-auto rounded-md border dark:border-gray-700">
              <table className="w-full">
                <tbody className="divide-y dark:divide-gray-700">
                  {people.map((person) => (
                    <PersonRow key={person.id} person={person} checked={!unchecked.has(person.id)} onToggle={toggle} />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <Button
                variant="destructive"
                className="gap-2"
                disabled={selectedIds.length === 0}
                onClick={() => setConfirming(true)}
              >
                <Unlink className="h-4 w-4" /> Unlink {plural(selectedIds.length, "person", "people")}
              </Button>
            </div>
          </>
        )
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlink {plural(selectedIds.length, "person", "people")}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their device IDs become free and all punches made with them become unlinked, so they stop counting for
              attendance. Linking again brings the punches back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkUnlink.isPending}>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={apply} disabled={bulkUnlink.isPending}>
              {bulkUnlink.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Unlink
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
