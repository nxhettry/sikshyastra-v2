"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useClassTest,
  useClassTestRoster,
  usePublishClassTest,
  useSaveClassTestResults,
} from "@/hooks/useClassTest";
import type { ClassTestRosterRow } from "@/service/class-test/api";

type Draft = { marksObtained: string; isAbsent: boolean };

type RowProps = {
  row: ClassTestRosterRow;
  draft: Draft;
  disabled: boolean;
  onChange: (studentId: string, patch: Partial<Draft>) => void;
};

const RosterRow = memo(function RosterRow({ row, draft, disabled, onChange }: RowProps) {
  const handleMarksChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange(row.studentUserId, { marksObtained: e.target.value }),
    [row.studentUserId, onChange]
  );
  const handleAbsentChange = useCallback(
    (checked: boolean | "indeterminate") =>
      onChange(row.studentUserId, { isAbsent: checked === true }),
    [row.studentUserId, onChange]
  );

  return (
    <tr>
      <td className="sticky left-0 z-10 bg-white p-2 text-sm dark:bg-gray-950">
        <div className="font-medium">{row.fullname}</div>
        <div className="text-xs text-gray-500">Roll {row.rollNumber ?? "—"}</div>
      </td>
      <td className="p-2">
        <Input
          type="number"
          min={0}
          value={draft.isAbsent ? "" : draft.marksObtained}
          onChange={handleMarksChange}
          disabled={disabled || draft.isAbsent}
          className="w-24"
        />
      </td>
      <td className="p-2">
        <div className="flex items-center gap-2">
          <Checkbox checked={draft.isAbsent} onCheckedChange={handleAbsentChange} disabled={disabled} />
          <span className="text-xs text-gray-500">Absent</span>
        </div>
      </td>
    </tr>
  );
});

type Props = {
  classTestId: string | null;
  onClose: () => void;
  canManage: boolean;
};

export function ClassTestMarksEntry({ classTestId, onClose, canManage }: Props) {
  const open = Boolean(classTestId);
  const { data: test } = useClassTest(classTestId ?? "", open);
  const { data: roster, isLoading: rosterLoading } = useClassTestRoster(classTestId ?? "", open);
  const saveResults = useSaveClassTestResults();
  const publishTest = usePublishClassTest();

  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);

  // Hydrate drafts once per (test, roster) load, not on every render.
  if (roster && classTestId && hydratedFor !== classTestId) {
    const next: Record<string, Draft> = {};
    roster.forEach((row) => {
      next[row.studentUserId] = {
        marksObtained: row.marksObtained != null ? String(row.marksObtained) : "",
        isAbsent: Boolean(row.isAbsent),
      };
    });
    setDrafts(next);
    setDirty(new Set());
    setHydratedFor(classTestId);
  }

  const handleRowChange = useCallback(
    (studentId: string, patch: Partial<Draft>) => {
      setDrafts((prev) => ({
        ...prev,
        [studentId]: { ...prev[studentId], ...patch },
      }));
      setDirty((prev) => new Set(prev).add(studentId));
    },
    []
  );

  const isPublished = test?.status === "published";
  const disabled = !canManage || isPublished;

  const dirtyCount = dirty.size;

  const handleSave = async () => {
    if (!classTestId || !test) return;
    if (dirty.size === 0) {
      toast.info("Nothing to save.");
      return;
    }
    const results = Array.from(dirty).map((studentId) => {
      const draft = drafts[studentId];
      const marks = draft.isAbsent || draft.marksObtained === "" ? null : Number(draft.marksObtained);
      return {
        studentId,
        isAbsent: draft.isAbsent,
        marksObtained: marks,
      };
    });

    const overLimit = results.find(
      (r) => !r.isAbsent && r.marksObtained != null && r.marksObtained > test.fullMarks
    );
    if (overLimit) {
      toast.error(`Marks cannot exceed full marks (${test.fullMarks}).`);
      return;
    }

    try {
      await saveResults.mutateAsync({ id: classTestId, results });
      toast.success(`Saved ${results.length} result(s)`);
      setDirty(new Set());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save results");
    }
  };

  const handlePublish = async () => {
    if (!classTestId) return;
    if (dirtyCount > 0) {
      toast.error("Save your changes before publishing.");
      return;
    }
    try {
      await publishTest.mutateAsync(classTestId);
      toast.success("Class test published");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to publish");
    }
  };

  const rosterRows = useMemo(() => roster ?? [], [roster]);

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full max-w-2xl overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {test?.title ?? "Class Test"}
            {isPublished && <Badge variant="secondary">Published</Badge>}
          </SheetTitle>
          <SheetDescription>
            {test?.subject?.name} • Full marks {test?.fullMarks}
            {test?.passMarks != null ? ` • Pass ${test.passMarks}` : ""}
          </SheetDescription>
        </SheetHeader>

        {isPublished && (
          <div className="mx-4 flex items-center gap-2 rounded-md bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            This test is published — results are locked.
          </div>
        )}

        <div className="px-4">
          {rosterLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : rosterRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No students found for this class.</p>
          ) : (
            <div className="max-h-[60vh] overflow-auto rounded-md border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 top-0 z-20 bg-gray-50 p-2 text-left dark:bg-gray-900">
                      Student
                    </th>
                    <th className="sticky top-0 z-10 bg-gray-50 p-2 text-left dark:bg-gray-900">Marks</th>
                    <th className="sticky top-0 z-10 bg-gray-50 p-2 text-left dark:bg-gray-900"></th>
                  </tr>
                </thead>
                <tbody>
                  {rosterRows.map((row) => (
                    <RosterRow
                      key={row.studentUserId}
                      row={row}
                      draft={drafts[row.studentUserId] ?? { marksObtained: "", isAbsent: false }}
                      disabled={disabled}
                      onChange={handleRowChange}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isPublished && canManage && (
          <SheetFooter className="flex-row justify-between gap-2">
            <span className="text-xs text-gray-500">
              {dirtyCount > 0 ? `${dirtyCount} unsaved change(s)` : "All changes saved"}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleSave} disabled={saveResults.isPending}>
                {saveResults.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save
              </Button>
              <Button onClick={handlePublish} disabled={publishTest.isPending}>
                {publishTest.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Publish
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
