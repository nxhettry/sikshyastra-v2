"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { useCourses } from "@/hooks/useCourses";
import { useCreateBatch, useUpdateBatch } from "@/hooks/useBatch";
import type { BatchRecord } from "@/service/batch/api";

const resolveYearId = (academicYearId: BatchRecord["academicYearId"]) =>
  typeof academicYearId === "string" ? academicYearId : academicYearId?._id ?? "";

/**
 * Create or rename a batch. The admission year is only editable on create:
 * it is what the cohort is named by and what its whole placement history
 * hangs off, so changing it later would silently rewrite that history.
 */
export function BatchFormDialog({
  batch,
  open,
  onOpenChange,
}: {
  batch: BatchRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isEdit = Boolean(batch);
  const { academicYears, selectedYear } = useAcademicYearContext();
  const { data: courses = [] } = useCourses();
  const createBatch = useCreateBatch();
  const updateBatch = useUpdateBatch();

  const [name, setName] = useState(batch?.name ?? "");
  const [description, setDescription] = useState(batch?.description ?? "");
  const [courseId, setCourseId] = useState(batch?.courseId ?? "");
  const [academicYearId, setAcademicYearId] = useState(
    batch ? resolveYearId(batch.academicYearId) : selectedYear?._id ?? "",
  );

  const activeCourses = useMemo(() => courses.filter((course) => course.isActive), [courses]);
  const isPending = createBatch.isPending || updateBatch.isPending;
  const canSubmit = name.trim().length > 0 && (isEdit || (!!courseId && !!academicYearId));

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    try {
      if (isEdit && batch) {
        await updateBatch.mutateAsync({
          id: batch._id,
          data: { name: name.trim(), description: description.trim() || undefined },
        });
        toast.success("Batch updated");
      } else {
        const year = academicYears.find((y) => y._id === academicYearId);
        await createBatch.mutateAsync({
          name: name.trim(),
          courseId,
          academicYearId,
          academicYear: year?.title,
          description: description.trim() || undefined,
        });
        toast.success("Batch created");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error((error as Error).message || "Could not save this batch");
    }
  }, [
    canSubmit,
    isEdit,
    batch,
    updateBatch,
    createBatch,
    name,
    description,
    courseId,
    academicYearId,
    academicYears,
    onOpenChange,
  ]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit ${batch?.name}` : "Add batch"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Rename this cohort or update its description."
              : "A cohort admitted into a course. It keeps its admission year for life and moves up a level each rollover."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="batch-name">Name</Label>
            <Input
              id="batch-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. BIT 2081 Batch"
              className="h-9"
            />
          </div>

          {!isEdit && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="batch-course">Course</Label>
                <Select value={courseId} onValueChange={setCourseId}>
                  <SelectTrigger id="batch-course" className="h-9">
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCourses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-year">Admitted in</Label>
                <Select value={academicYearId} onValueChange={setAcademicYearId}>
                  <SelectTrigger id="batch-year" className="h-9">
                    <SelectValue placeholder="Select academic year" />
                  </SelectTrigger>
                  <SelectContent>
                    {academicYears.map((year) => (
                      <SelectItem key={year._id} value={year._id}>
                        {year.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Fixed once created — the cohort is named by it and its placement history hangs
                  off it.
                </p>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="batch-description">Description (optional)</Label>
            <Textarea
              id="batch-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending ? "Saving…" : isEdit ? "Save" : "Create batch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
