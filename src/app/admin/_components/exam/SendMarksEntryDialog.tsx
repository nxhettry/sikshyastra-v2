"use client";

import { useCallback, useMemo, useState } from "react";
import { AlertTriangle, Loader2, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { useAssignmentSuggestions, useSendExamAssignments } from "@/hooks/useExam";
import { ASSIGNMENT_STATUS, pairKey, type PairAssignment } from "./useMarksAssignments";
import { formatClassLabel } from "@/lib/class-label";
import type { ClassSection, Subject } from "./types";

type Pair = { classSectionId: string; subjectId: string };

type Props = {
  examId: string;
  pairs: Pair[];
  classSections: ClassSection[];
  subjects: Subject[];
  byPair: Record<string, PairAssignment>;
  teacherOptions: SearchSelectOption[];
  onClose: () => void;
};

export function SendMarksEntryDialog({
  examId,
  pairs,
  classSections,
  subjects,
  byPair,
  teacherOptions,
  onClose,
}: Props) {
  const single = pairs.length === 1;
  const { data: suggestionsData, isLoading: suggestionsLoading } = useAssignmentSuggestions(examId, true);
  const send = useSendExamAssignments(examId);

  // Only user overrides live in state; defaults derive from the current
  // assignment, then the class routine.
  const [teacherOverrides, setTeacherOverrides] = useState<Record<string, string>>({});
  const [includeOverrides, setIncludeOverrides] = useState<Record<string, boolean>>({});

  const suggestions = useMemo(() => {
    const map = new Map<string, string[]>();
    (suggestionsData?.items ?? []).forEach((s) => map.set(pairKey(s.classSectionId, s.subjectId), s.teacherIds));
    return map;
  }, [suggestionsData]);

  const classNames = useMemo(
    () => new Map(classSections.map((cs) => [cs.id, formatClassLabel(cs.className, cs.sectionName)])),
    [classSections],
  );
  const subjectNames = useMemo(() => new Map(subjects.map((s) => [s.id, s.name])), [subjects]);

  const rows = useMemo(
    () =>
      pairs.map((pair) => {
        const key = pairKey(pair.classSectionId, pair.subjectId);
        const current = byPair[key];
        const routineTeachers = suggestions.get(key) ?? [];
        const teacherId = teacherOverrides[key] ?? current?.teacherId ?? routineTeachers[0] ?? "";
        const changed = !current || current.teacherId !== teacherId;
        const included = includeOverrides[key] ?? (single || (changed && !!teacherId));
        return {
          ...pair,
          key,
          current,
          teacherId,
          included,
          fromRoutine: !!teacherId && routineTeachers.includes(teacherId),
          resetsProgress: !!current && changed && current.status !== "Draft",
        };
      }),
    [pairs, byPair, suggestions, teacherOverrides, includeOverrides, single],
  );

  const selected = rows.filter((row) => row.included);
  const missingTeacher = selected.some((row) => !row.teacherId);

  const handleTeacherChange = useCallback((key: string, teacherId: string) => {
    setTeacherOverrides((prev) => ({ ...prev, [key]: teacherId }));
    setIncludeOverrides((prev) => ({ ...prev, [key]: true }));
  }, []);

  const handleSend = useCallback(async () => {
    await send.mutateAsync({
      assignments: selected.map(({ classSectionId, subjectId, teacherId }) => ({
        classSectionId,
        subjectId,
        teacherId,
      })),
    });
    onClose();
  }, [send, selected, onClose]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{single ? "Send marks entry" : "Send marks entry to teachers"}</DialogTitle>
          <DialogDescription>
            Each teacher gets the marks entry form for their subject in the app, plus a
            notification. Teachers are pre-filled from the class routine. Pick anyone to
            override.
          </DialogDescription>
        </DialogHeader>

        {suggestionsLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Matching routine teachers…
          </div>
        ) : (
          <div className="divide-y divide-gray-100 rounded-md border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
            {rows.map((row) => (
              <div key={row.key} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                {!single && (
                  <Checkbox
                    checked={row.included}
                    onCheckedChange={(checked) =>
                      setIncludeOverrides((prev) => ({ ...prev, [row.key]: !!checked }))
                    }
                    aria-label="Include"
                  />
                )}
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {subjectNames.get(row.subjectId) ?? "Subject"}
                  </p>
                  <p className="text-xs text-gray-500">{classNames.get(row.classSectionId) ?? "Class"}</p>
                </div>
                <div className="w-36 text-xs">
                  {row.current ? (
                    <>
                      <Badge variant={ASSIGNMENT_STATUS[row.current.status].variant}>
                        {ASSIGNMENT_STATUS[row.current.status].label}
                      </Badge>
                      <p className="mt-1 truncate text-gray-500">{row.current.teacherName}</p>
                    </>
                  ) : (
                    <span className="text-gray-400">Not sent</span>
                  )}
                </div>
                <div className="w-56">
                  <SearchSelect
                    size="sm"
                    value={row.teacherId}
                    options={teacherOptions}
                    placeholder="Pick a teacher"
                    invalid={row.included && !row.teacherId}
                    onChange={(teacherId) => handleTeacherChange(row.key, teacherId)}
                    ariaLabel="Teacher"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    {row.fromRoutine
                      ? "From class routine"
                      : row.teacherId
                        ? "Manual pick"
                        : "No routine teacher for this subject"}
                  </p>
                </div>
                {row.included && row.resetsProgress && (
                  <p className="flex w-full items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Reassigning returns this subject to Draft and unlocks its marks for the new teacher.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={send.isPending || suggestionsLoading || selected.length === 0 || missingTeacher}
          >
            {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send {selected.length > 0 ? `(${selected.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
