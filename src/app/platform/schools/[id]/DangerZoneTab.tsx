"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SchoolDetail } from "../../api";
import { useArchiveSchool, useHardDeleteSchool, useRestoreSchool } from "./hooks";

export function DangerZoneTab({ school }: { school: SchoolDetail }) {
  const router = useRouter();
  const archiveMutation = useArchiveSchool(school.id);
  const restoreMutation = useRestoreSchool(school.id);
  const hardDeleteMutation = useHardDeleteSchool(school.id);
  const [confirmSlug, setConfirmSlug] = useState("");

  const onArchive = async () => {
    try {
      await archiveMutation.mutateAsync();
      toast.success("School archived");
    } catch (error) {
      toast.error("Failed to archive school");
    }
  };

  const onRestore = async () => {
    try {
      await restoreMutation.mutateAsync();
      toast.success("School restored");
    } catch (error) {
      toast.error("Failed to restore school");
    }
  };

  const onHardDelete = async () => {
    try {
      await hardDeleteMutation.mutateAsync(confirmSlug);
      toast.success("School permanently deleted");
      router.push("/platform/schools");
    } catch (error) {
      toast.error("Failed to delete school", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-3 border-amber-300">
        <h3 className="font-semibold">Archive</h3>
        <p className="text-sm text-gray-500">
          Hides this school from the default list and suspends logins. Fully reversible — nothing
          is deleted.
        </p>
        {school.archivedAt ? (
          <Button variant="outline" onClick={onRestore} disabled={restoreMutation.isPending}>
            {restoreMutation.isPending ? "Restoring..." : "Restore school"}
          </Button>
        ) : (
          <Button variant="outline" onClick={onArchive} disabled={archiveMutation.isPending}>
            {archiveMutation.isPending ? "Archiving..." : "Archive school"}
          </Button>
        )}
      </Card>

      <Card className="p-5 space-y-3 border-red-300">
        <h3 className="font-semibold text-red-700">Permanently delete</h3>
        <p className="text-sm text-gray-500">
          Irreversibly deletes this school and every record tied to it — students, staff,
          accounting history, everything. Only possible once the school is archived.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={!school.archivedAt}>
              Delete permanently
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>This cannot be undone</AlertDialogTitle>
              <AlertDialogDescription>
                Type <span className="font-mono font-semibold">{school.slug}</span> to confirm
                permanently deleting &quot;{school.schoolName}&quot; and all of its data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1">
              <Label htmlFor="confirm-slug">School code</Label>
              <Input
                id="confirm-slug"
                value={confirmSlug}
                onChange={(e) => setConfirmSlug(e.target.value)}
                placeholder={school.slug}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setConfirmSlug("")}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onHardDelete}
                disabled={confirmSlug !== school.slug || hardDeleteMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
              >
                {hardDeleteMutation.isPending ? "Deleting..." : "Permanently delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    </div>
  );
}
