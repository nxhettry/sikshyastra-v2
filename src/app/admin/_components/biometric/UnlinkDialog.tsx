"use client";

import { useCallback } from "react";
import { Loader2 } from "lucide-react";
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
import { useDeleteDeviceLink } from "@/hooks/useAttendanceDevice";
import type { DevicePerson } from "@/service/attendance-device/api";

export function UnlinkDialog({ person, onClose }: { person: DevicePerson | null; onClose: () => void }) {
  const deleteLink = useDeleteDeviceLink();

  const confirm = useCallback(async () => {
    if (!person) return;
    try {
      await deleteLink.mutateAsync(person.id);
      onClose();
    } catch {
      // Error already shown by the mutation.
    }
  }, [deleteLink, onClose, person]);

  return (
    <AlertDialog open={Boolean(person)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Unlink device ID #{person?.biometricId}?</AlertDialogTitle>
          <AlertDialogDescription>
            {person?.fullname} will no longer get attendance from this device ID. All punches made with it, including past
            ones, become unlinked and stop counting for anyone. Nothing is deleted: linking the ID again brings them back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteLink.isPending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={deleteLink.isPending}>
            {deleteLink.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Unlink
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
