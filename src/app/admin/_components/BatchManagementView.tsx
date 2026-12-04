"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  Boxes,
  Edit,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useBatches, useDeleteBatch } from "@/hooks/useBatch";
import { useCourses } from "@/hooks/useCourses";
import { useBatchTimeline } from "@/hooks/usePlacements";
import { usePermission } from "@/hooks/usePermission";
import type { BatchRecord } from "@/service/batch/api";
import { BatchFormDialog } from "./BatchFormDialog";

const resolveYearTitle = (academicYearId: BatchRecord["academicYearId"]) =>
  typeof academicYearId === "string" ? null : academicYearId?.title ?? null;

/**
 * Batches — the admission cohorts. A batch is permanent: it records the year
 * it was admitted and keeps that value for life while moving up a level each
 * year. Which level it currently sits at is not a property of the batch, it
 * is the placement timeline shown when a row is expanded.
 *
 * Academic years and course levels are managed in Settings; this screen
 * deliberately does not duplicate them.
 */
export function BatchManagementView() {
  const { data, isLoading } = useBatches();
  const { data: courses = [] } = useCourses();
  const deleteBatch = useDeleteBatch();
  const { has } = usePermission();
  const canManage = has("classes:manage");

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<BatchRecord | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BatchRecord | null>(null);

  const courseTitleById = useMemo(
    () => new Map(courses.map((course) => [course.id, course.title])),
    [courses],
  );

  const batches = useMemo(() => data?.batches ?? [], [data]);

  const toggleExpanded = useCallback(
    (id: string) => setExpandedId((current) => (current === id ? null : id)),
    [],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteBatch.mutateAsync(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error((error as Error).message || "Could not delete this batch");
    }
  }, [deleteTarget, deleteBatch]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Admission cohorts. Each keeps the year it was admitted and moves up a level each
          rollover — expand a batch to see the path it has taken.
        </p>
        {canManage && (
          <Button size="sm" className="shrink-0 gap-1.5" onClick={() => setIsCreating(true)}>
            <Plus className="h-4 w-4" />
            Add batch
          </Button>
        )}
      </div>

      {batches.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white py-14 text-center dark:border-gray-700 dark:bg-gray-800">
          <Boxes className="mx-auto mb-2 h-12 w-12 text-gray-400" />
          <p className="text-gray-500">No batches yet.</p>
          <p className="mt-1 text-sm text-gray-400">
            A batch is created when a cohort is admitted into a course.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {batches.map((batch) => (
            <BatchRow
              key={batch._id}
              batch={batch}
              courseTitle={batch.courseId ? courseTitleById.get(batch.courseId) ?? null : null}
              isExpanded={expandedId === batch._id}
              canManage={canManage}
              onToggle={toggleExpanded}
              onEdit={setEditing}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {(isCreating || editing) && (
        <BatchFormDialog
          batch={editing}
          open
          onOpenChange={(next) => {
            if (next) return;
            setIsCreating(false);
            setEditing(null);
          }}
        />
      )}

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(next) => !next && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the batch. Students already enrolled through it keep their enrollment
              history — but the batch will no longer be selectable for new admissions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteBatch.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteBatch.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function BatchRow({
  batch,
  courseTitle,
  isExpanded,
  canManage,
  onToggle,
  onEdit,
  onDelete,
}: {
  batch: BatchRecord;
  courseTitle: string | null;
  isExpanded: boolean;
  canManage: boolean;
  onToggle: (id: string) => void;
  onEdit: (batch: BatchRecord) => void;
  onDelete: (batch: BatchRecord) => void;
}) {
  const admittedIn = resolveYearTitle(batch.academicYearId) ?? batch.academicYear;

  return (
    <Card className="overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onToggle(batch._id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onToggle(batch._id);
        }}
        className="flex cursor-pointer items-center justify-between gap-3 p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium">{batch.name}</span>
            {!batch.isActive && (
              <Badge variant="outline" className="text-xs text-gray-500">
                Inactive
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-500">
            {courseTitle ?? "No course"}
            {admittedIn ? ` · admitted ${admittedIn}` : ""}
          </p>
        </div>

        {canManage && (
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(batch);
              }}
            >
              <Edit className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(batch);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {isExpanded && <BatchTimeline batchId={batch._id} />}
    </Card>
  );
}

/** Mounted only while a row is open, so a long batch list issues no timeline requests. */
function BatchTimeline({ batchId }: { batchId: string }) {
  const { data: timeline = [], isLoading } = useBatchTimeline(batchId);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 border-t px-4 py-3 text-sm text-gray-500 dark:border-gray-800">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading placements…
      </div>
    );
  }

  if (timeline.length === 0) {
    return (
      <p className="border-t px-4 py-3 text-sm text-gray-500 dark:border-gray-800">
        This batch has not been placed at a level yet — it gets a placement when its first
        student is admitted.
      </p>
    );
  }

  return (
    <div className="border-t px-4 py-3 dark:border-gray-800">
      <div className="flex flex-wrap items-center gap-2">
        {timeline.map((entry, index) => (
          <div key={entry.id} className="flex items-center gap-2">
            {index > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-400" />}
            <div className="rounded-lg border px-2.5 py-1.5 dark:border-gray-700">
              <p className="text-xs font-medium">{entry.className}</p>
              <p className="text-[11px] text-gray-500">
                {entry.termName} · {entry.studentCount}{" "}
                {entry.studentCount === 1 ? "student" : "students"}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
