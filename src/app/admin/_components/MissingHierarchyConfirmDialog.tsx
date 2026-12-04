"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DualDateInput } from "@/components/DualDateInput";
import { toNepaliDateSchema } from "@/lib/calendar-date";
import { useAcademicHierarchy } from "@/hooks/useAcademicHierarchy";
import type { MissingHierarchyDiff } from "@/lib/student-bulk/hierarchy-types";
import type {
  ResolveMissingAcademicYear,
  ResolveMissingClass,
} from "@/service/academic-hierarchy/api";
import { ApiClientError } from "@/lib/api/client";

interface MissingHierarchyConfirmDialogProps {
  diff: MissingHierarchyDiff;
  onCancel: () => void;
  onResolved: () => void;
}

interface YearDraft {
  englishStartDate: string;
  englishEndDate: string;
}

export function MissingHierarchyConfirmDialog({
  diff,
  onCancel,
  onResolved,
}: MissingHierarchyConfirmDialogProps) {
  const { resolve } = useAcademicHierarchy();
  const [yearDrafts, setYearDrafts] = useState<Record<string, YearDraft>>({});
  const [classGrades, setClassGrades] = useState<Record<string, string>>({});

  const classKey = (c: { academicYearTitle: string; batchName: string; name: string }) =>
    `${c.academicYearTitle}::${c.batchName}::${c.name}`;

  const gradeFor = useMemo(
    () => (c: { academicYearTitle: string; batchName: string; name: string }) =>
      classGrades[classKey(c)] ?? c.name,
    [classGrades],
  );

  const totalItems =
    diff.academicYears.length + diff.batches.length + diff.classes.length + diff.sections.length;

  const handleConfirm = async () => {
    const academicYears: ResolveMissingAcademicYear[] = [];
    for (const year of diff.academicYears) {
      const draft = yearDrafts[year.title];
      if (!draft?.englishStartDate || !draft?.englishEndDate) {
        toast.error(`Enter start and end dates for academic year "${year.title}"`);
        return;
      }
      const nepaliStartDate = toNepaliDateSchema(draft.englishStartDate);
      const nepaliEndDate = toNepaliDateSchema(draft.englishEndDate);
      if (!nepaliStartDate || !nepaliEndDate) {
        toast.error(`Could not convert the dates for academic year "${year.title}" to BS`);
        return;
      }
      if (new Date(draft.englishStartDate) >= new Date(draft.englishEndDate)) {
        toast.error(`Academic year "${year.title}": end date must be after the start date`);
        return;
      }
      academicYears.push({
        title: year.title,
        englishStartDate: draft.englishStartDate,
        englishEndDate: draft.englishEndDate,
        nepaliStartDate,
        nepaliEndDate,
      });
    }

    const classes: ResolveMissingClass[] = diff.classes.map((c) => ({
      name: c.name,
      grade: gradeFor(c),
      academicYearTitle: c.academicYearTitle,
      batchName: c.batchName,
    }));

    try {
      const result = await resolve.mutateAsync({
        academicYears,
        batches: diff.batches,
        classes,
        sections: diff.sections,
      });

      const failures = [
        ...result.academicYears,
        ...result.batches,
        ...result.classes,
        ...result.sections,
      ].filter((o) => o.status === "failed");

      if (failures.length > 0) {
        toast.error(`${failures.length} item(s) could not be created — see console for details`);
        console.error("Hierarchy resolve failures", failures);
        return;
      }

      toast.success("Academic structure created — re-checking your file...");
      onResolved();
    } catch (error) {
      const message =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Failed to create the missing academic structure";
      toast.error(message);
    }
  };

  return (
    <div className="space-y-4 py-2">
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-medium text-amber-800">
            This file references {totalItems} new academic {totalItems === 1 ? "item" : "items"} that
            don&apos;t exist yet
          </p>
          <p className="text-sm text-amber-700">
            Review and confirm below to create them, then your file will be re-checked automatically.
          </p>
        </div>
      </div>

      {diff.academicYears.length > 0 && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-800">
            New academic years ({diff.academicYears.length})
          </p>
          {diff.academicYears.map((year) => {
            const draft = yearDrafts[year.title] ?? { englishStartDate: "", englishEndDate: "" };
            return (
              <div key={year.title} className="grid grid-cols-1 gap-3 border-t pt-3 first:border-t-0 first:pt-0 sm:grid-cols-3 sm:items-end">
                <div>
                  <Label className="text-xs text-slate-500">Title</Label>
                  <p className="text-sm font-medium text-slate-800">{year.title}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Start date</Label>
                  <DualDateInput
                    value={draft.englishStartDate}
                    onChange={(value) =>
                      setYearDrafts((prev) => ({
                        ...prev,
                        [year.title]: { ...draft, englishStartDate: value },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">End date</Label>
                  <DualDateInput
                    value={draft.englishEndDate}
                    onChange={(value) =>
                      setYearDrafts((prev) => ({
                        ...prev,
                        [year.title]: { ...draft, englishEndDate: value },
                      }))
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {diff.batches.length > 0 && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-800">New batches ({diff.batches.length})</p>
          <ul className="text-sm text-slate-600">
            {diff.batches.map((b) => (
              <li key={`${b.academicYearTitle}::${b.name}`}>
                {b.name} <span className="text-slate-400">— {b.academicYearTitle}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {diff.classes.length > 0 && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-800">New classes ({diff.classes.length})</p>
          {diff.classes.map((c) => (
            <div key={classKey(c)} className="grid grid-cols-1 gap-3 border-t pt-3 first:border-t-0 first:pt-0 sm:grid-cols-3 sm:items-end">
              <div>
                <Label className="text-xs text-slate-500">Name</Label>
                <p className="text-sm font-medium text-slate-800">{c.name}</p>
                <p className="text-xs text-slate-400">
                  {c.academicYearTitle} / {c.batchName}
                </p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Grade</Label>
                <Input
                  value={gradeFor(c)}
                  onChange={(e) =>
                    setClassGrades((prev) => ({ ...prev, [classKey(c)]: e.target.value }))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {diff.sections.length > 0 && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-800">New sections ({diff.sections.length})</p>
          <ul className="text-sm text-slate-600">
            {diff.sections.map((s) => (
              <li key={`${s.academicYearTitle}::${s.batchName}::${s.parentClassName}::${s.name}`}>
                {s.parentClassName} &gt; {s.name}{" "}
                <span className="text-slate-400">
                  — {s.academicYearTitle} / {s.batchName}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={resolve.isPending}>
          Cancel
        </Button>
        <Button onClick={handleConfirm} disabled={resolve.isPending}>
          {resolve.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Create &amp; Continue
        </Button>
      </div>
    </div>
  );
}
