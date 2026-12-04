"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, GraduationCap, Loader2, XCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { isDuplicateSection } from "@/lib/class-label";
import { useAcademicTerms } from "@/hooks/useAcademicTerms";
import {
  RolloverCommitResult,
  RolloverDueHandling,
  RolloverGroup,
  useCommitRollover,
  useRolloverPreview,
} from "@/hooks/useRollover";

/**
 * Per-course promotion: preview every currently-enrolled student's proposed
 * move (next level, or graduate at the final level) grouped by batch, let
 * the principal uncheck anyone they want to leave for manual handling (a
 * repeat, a withdrawal, etc.), then commit. The backend re-derives every
 * source/target class and batch itself — this dialog only ever sends which
 * students to move.
 */
export function RolloverWizardDialog({
  courseId,
  courseTitle,
  open,
  onOpenChange,
}: {
  courseId: string;
  courseTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: preview, isLoading, refetch } = useRolloverPreview(open ? courseId : null);
  const { data: yearsData } = useAcademicYears(undefined, { enabled: open });
  const academicYears = (yearsData?.data ?? []) as { _id: string; title: string }[];
  const commitMutation = useCommitRollover();

  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [targetAcademicYearId, setTargetAcademicYearId] = useState("");
  const [termId, setTermId] = useState("");
  const [dueHandling, setDueHandling] = useState<RolloverDueHandling>("block");

  const { data: terms = [] } = useAcademicTerms(targetAcademicYearId || null);

  // The year's terms are generated with the year, so there is always at
  // least one. Default to the one already running (or the first planned),
  // which for an annual course is the year's single "Full Year".
  useEffect(() => {
    if (terms.length === 0) {
      setTermId("");
      return;
    }
    const preferred = terms.find((term) => term.status === "active") ?? terms[0];
    setTermId((current) => (terms.some((term) => term.id === current) ? current : preferred.id));
  }, [terms]);

  // Reset per-open state — a stale exclusion list or leftover result from a
  // previous course shouldn't bleed into the next time this dialog opens.
  useEffect(() => {
    if (open) {
      setExcludedIds(new Set());
      commitMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, courseId]);

  const allStudentIds = useMemo(
    () => (preview?.groups ?? []).flatMap((g) => g.students.map((s) => s.studentUserId)),
    [preview],
  );
  const includedCount = allStudentIds.length - excludedIds.size;

  const toggleStudent = (studentUserId: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentUserId)) next.delete(studentUserId);
      else next.add(studentUserId);
      return next;
    });
  };

  const toggleGroup = (group: RolloverGroup, include: boolean) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      for (const student of group.students) {
        if (include) next.delete(student.studentUserId);
        else next.add(student.studentUserId);
      }
      return next;
    });
  };

  const handleCommit = () => {
    if (!targetAcademicYearId) return;
    const includedStudentIds = allStudentIds.filter((id) => !excludedIds.has(id));
    if (includedStudentIds.length === 0) return;

    commitMutation.mutate(
      {
        courseId,
        input: {
          targetAcademicYearId,
          termId: termId || undefined,
          dueHandling,
          includedStudentIds,
        },
      },
      { onSuccess: () => refetch() },
    );
  };

  const result = commitMutation.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rollover — {courseTitle}</DialogTitle>
          <DialogDescription>
            Every currently-enrolled student moves up one level; final-level students graduate. Uncheck anyone
            you want to handle separately (a repeat, a withdrawal, etc.).
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : !preview || preview.totalStudents === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">No currently-enrolled students found for this course.</p>
        ) : result ? (
          <RolloverResultSummary result={result} onClose={() => onOpenChange(false)} />
        ) : (
          <div className="space-y-5">
            <div className="space-y-4">
              {preview.groups.map((group) => (
                <RolloverGroupCard
                  key={`${group.sourceClassId}-${group.batchId}`}
                  group={group}
                  excludedIds={excludedIds}
                  onToggleStudent={toggleStudent}
                  onToggleGroup={toggleGroup}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="space-y-1.5">
                <Label htmlFor="rollover-target-year">Target academic year</Label>
                <Select value={targetAcademicYearId} onValueChange={setTargetAcademicYearId}>
                  <SelectTrigger id="rollover-target-year" className="h-9">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {academicYears.map((year) => (
                      <SelectItem key={year._id} value={year._id}>
                        {year.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rollover-due-handling">Outstanding dues</Label>
                <Select value={dueHandling} onValueChange={(v) => setDueHandling(v as RolloverDueHandling)}>
                  <SelectTrigger id="rollover-due-handling" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="block">Block promotion until cleared</SelectItem>
                    <SelectItem value="carry_forward">Carry forward to new class</SelectItem>
                    <SelectItem value="waive">Waive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="rollover-term">Target term</Label>
                <Select value={termId} onValueChange={setTermId} disabled={terms.length === 0}>
                  <SelectTrigger id="rollover-term" className="h-9">
                    <SelectValue placeholder={targetAcademicYearId ? "Select term" : "Select a year first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {terms.map((term) => (
                      <SelectItem key={term.id} value={term.id}>
                        {term.name}
                        {term.status === "active" ? " (current)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {commitMutation.isError && (
              <p className="text-sm text-red-600">{(commitMutation.error as Error).message}</p>
            )}
          </div>
        )}

        {!result && preview && preview.totalStudents > 0 && (
          <DialogFooter className="flex items-center justify-between sm:justify-between">
            <p className="text-sm text-gray-500">{includedCount} of {allStudentIds.length} students selected</p>
            <Button
              onClick={handleCommit}
              disabled={!targetAcademicYearId || includedCount === 0 || commitMutation.isPending}
            >
              {commitMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Confirm rollover
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RolloverGroupCard({
  group,
  excludedIds,
  onToggleStudent,
  onToggleGroup,
}: {
  group: RolloverGroup;
  excludedIds: Set<string>;
  onToggleStudent: (id: string) => void;
  onToggleGroup: (group: RolloverGroup, include: boolean) => void;
}) {
  const includedInGroup = group.students.filter((s) => !excludedIds.has(s.studentUserId)).length;
  const allIncluded = includedInGroup === group.students.length;

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between gap-2 bg-gray-50 dark:bg-gray-900 px-3 py-2">
        <div className="flex items-center gap-2 text-sm min-w-0">
          <Badge variant="outline" className="shrink-0">{group.batchName}</Badge>
          <span className="font-medium truncate">{group.sourceClassName}</span>
          {group.isFinalLevel ? (
            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 shrink-0">
              <GraduationCap className="h-3.5 w-3.5" /> Graduates
            </span>
          ) : (
            <span className="flex items-center gap-1 text-gray-500 shrink-0">
              <ArrowRight className="h-3.5 w-3.5" /> {group.targetClassName}
            </span>
          )}
        </div>
        <button
          type="button"
          className="text-xs text-emerald-600 hover:underline shrink-0"
          onClick={() => onToggleGroup(group, !allIncluded)}
        >
          {allIncluded ? "Deselect all" : "Select all"}
        </button>
      </div>

      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {group.students.map((student) => (
          <label
            key={student.studentUserId}
            className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900/50"
          >
            <Checkbox
              checked={!excludedIds.has(student.studentUserId)}
              onCheckedChange={() => onToggleStudent(student.studentUserId)}
            />
            <span className="truncate flex-1">{student.fullname}</span>
            {student.sectionName && !isDuplicateSection(group.sourceClassName, student.sectionName) && <Badge variant="secondary" className="shrink-0">{student.sectionName}</Badge>}
          </label>
        ))}
      </div>
    </div>
  );
}

function RolloverResultSummary({
  result,
  onClose,
}: {
  result: RolloverCommitResult;
  onClose: () => void;
}) {
  const failures = useMemo(() => result.results.filter((r) => !r.success), [result.results]);
  const diverged = useMemo(
    () => result.results.filter((r) => r.success && r.enrollmentSyncError),
    [result.results],
  );

  return (
    <div className="space-y-4 py-2">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 py-3">
          <p className="text-2xl font-semibold text-emerald-600">{result.succeeded}</p>
          <p className="text-xs text-gray-500">Succeeded</p>
        </div>
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 py-3">
          <p className="text-2xl font-semibold text-gray-500">{result.skipped}</p>
          <p className="text-xs text-gray-500">Skipped</p>
        </div>
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 py-3">
          <p className="text-2xl font-semibold text-red-600">{result.failed}</p>
          <p className="text-xs text-gray-500">Failed</p>
        </div>
      </div>

      {failures.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium flex items-center gap-1.5"><XCircle className="h-4 w-4 text-red-500" /> Needs attention</p>
          {failures.map((f) => (
            <p key={f.studentId} className="text-xs text-gray-500 pl-5">{f.error || "Unknown error"}</p>
          ))}
        </div>
      )}

      {diverged.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-3">
          <p className="text-sm font-medium flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
            <XCircle className="h-4 w-4" /> Promoted, but the enrollment record did not follow
          </p>
          <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
            Fees and admission moved for {diverged.length} student{diverged.length === 1 ? "" : "s"}; their class
            placement did not. Resolve each one before the next rollover.
          </p>
          {diverged.map((d) => (
            <p key={d.studentId} className="text-xs text-amber-700 dark:text-amber-400 pl-5">
              {d.enrollmentSyncError}
            </p>
          ))}
        </div>
      )}

      {failures.length === 0 && diverged.length === 0 && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4" /> All selected students moved successfully.
        </p>
      )}

      <DialogFooter>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </div>
  );
}
