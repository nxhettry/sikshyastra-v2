"use client";

import { useCallback, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateDeviceLink, useUpdateDeviceLink } from "@/hooks/useAttendanceDevice";
import type { DevicePerson } from "@/service/attendance-device/api";
import { DeviceIdPicker, PickedDeviceId } from "./DeviceIdPicker";
import { plural } from "./format";
import { PersonCell } from "./PersonCell";
import { PersonPicker } from "./PersonPicker";
import { defaultReassign, ReassignChoice, ReassignValue, toReassignFrom } from "./ReassignChoice";

/**
 * - link: attach a free device ID to a person without one (either side may be prefilled)
 * - change: give a linked person a different device ID; their past punches stay with them
 * - move: hand a linked person's device ID to someone else
 */
export type LinkDialogTarget =
  | { mode: "link"; device?: PickedDeviceId; person?: DevicePerson }
  | { mode: "change"; person: DevicePerson }
  | { mode: "move"; person: DevicePerson };

const TITLES = {
  link: "Link device ID",
  change: "Change device ID",
  move: "Move device ID to someone else",
} as const;

const DESCRIPTIONS = {
  link: "Punches with this ID will count for the person you pick, including past ones.",
  change: "Punches already made with the old ID stay with this person. The old ID becomes free.",
  move: "Use this when a device ID is reused for a different person.",
} as const;

export const DIALOG_CLASS =
  "flex h-full max-h-screen max-w-none flex-col overflow-y-auto rounded-none sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-lg";

function LinkDialogBody({ target, onClose }: { target: LinkDialogTarget; onClose: () => void }) {
  const [device, setDevice] = useState<PickedDeviceId | null>(target.mode === "link" ? target.device ?? null : null);
  const [person, setPerson] = useState<DevicePerson | null>(target.mode === "link" ? target.person ?? null : null);
  const [reassign, setReassign] = useState<ReassignValue>(defaultReassign);

  const createLink = useCreateDeviceLink();
  const updateLink = useUpdateDeviceLink();
  const isPending = createLink.isPending || updateLink.isPending;

  const needsDevicePicker = target.mode === "change" || (target.mode === "link" && !target.device);
  const needsPersonPicker = target.mode === "move" || (target.mode === "link" && !target.person);
  const subject = target.mode === "link" ? null : target.person;

  const canSubmit = target.mode === "move" ? Boolean(person) : Boolean(device && (subject || person));

  const submit = useCallback(async () => {
    try {
      if (target.mode === "link" && device && person) {
        await createLink.mutateAsync({ deviceUserId: device.deviceUserId, userId: person.id });
      } else if (target.mode === "change" && device) {
        await updateLink.mutateAsync({ userId: target.person.id, data: { deviceUserId: device.deviceUserId } });
      } else if (target.mode === "move" && person) {
        await updateLink.mutateAsync({
          userId: target.person.id,
          data: { newUserId: person.id, reassignFrom: toReassignFrom(reassign) },
        });
      } else {
        return;
      }
      onClose();
    } catch {
      // The mutation already shows the error; keep the dialog open to fix it.
    }
  }, [createLink, device, onClose, person, reassign, target, updateLink]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{TITLES[target.mode]}</DialogTitle>
        <DialogDescription>{DESCRIPTIONS[target.mode]}</DialogDescription>
      </DialogHeader>

      <div className="flex-1 space-y-4">
        {subject && (
          <div className="flex items-center justify-between gap-3 rounded-md border p-3 dark:border-gray-700">
            <PersonCell person={subject} />
            <span className="shrink-0 text-sm font-semibold">#{subject.biometricId}</span>
          </div>
        )}

        {target.mode === "link" && target.device && (
          <div className="rounded-md border p-3 text-sm dark:border-gray-700">
            <span className="font-semibold">#{target.device.deviceUserId}</span>
            {target.device.deviceName && <span className="ml-2 text-gray-600">{target.device.deviceName}</span>}
          </div>
        )}

        {target.mode === "link" && target.person && <PersonCell person={target.person} />}

        {needsDevicePicker && (
          <div className="space-y-1">
            <p className="text-sm font-medium">{target.mode === "change" ? "New device ID" : "Device ID"}</p>
            <DeviceIdPicker selected={device} onSelect={setDevice} />
          </div>
        )}

        {needsPersonPicker && (
          <div className="space-y-1">
            <p className="text-sm font-medium">{target.mode === "move" ? "Move to" : "Person"}</p>
            <PersonPicker selected={person} onSelect={setPerson} excludeUserId={subject?.id} />
          </div>
        )}

        {target.mode === "move" && <ReassignChoice value={reassign} onChange={setReassign} />}

        {device && device.unlinkedPunchCount !== null && target.mode !== "move" && (
          <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-100">
            {device.unlinkedPunchCount > 0
              ? `${plural(device.unlinkedPunchCount, "past punch", "past punches")} will be attached.`
              : "No past punches with this ID yet."}
          </p>
        )}
        {target.mode === "move" && person && (
          <p className="flex flex-wrap items-center gap-2 rounded-md bg-blue-50 p-3 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-100">
            #{target.person.biometricId}: {target.person.fullname} <ArrowRight className="h-4 w-4" /> {person.fullname}
          </p>
        )}
      </div>

      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={!canSubmit || isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {target.mode === "move" ? "Move" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function LinkDialog({ target, onClose }: { target: LinkDialogTarget | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={DIALOG_CLASS}>
        {target && <LinkDialogBody key={JSON.stringify(target)} target={target} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
