"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { classApi } from "@/service/class/api";
import { subjectApi } from "@/service/subject/api";
import { useTeachers } from "@/hooks/useTeachers";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { useEnsureRoutine, useRoutine, useUpsertPeriods, useCopyDay } from "@/hooks/useRoutine";
import { ApiClientError } from "@/lib/api/client";
import type { DayOfWeek, RoutineConflict, RoutineIdentity, RoutineSlot } from "@/service/routine/api";
import { RoutineGrid } from "./RoutineGrid";
import { SlotEditorSheet } from "./SlotEditorSheet";
import type { RoutineClassOption } from "./types";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { formatClassLabel } from "@/lib/class-label";
import { mapRoutineToClassRoutineData } from "@/lib/printing";
import { useSchoolBrand } from "@/hooks/useSchoolBrand";

type RawClass = {
  id?: string;
  _id?: string;
  name: string;
  parentClass?: string | { id?: string; _id?: string; name?: string } | null;
};

type RawSubject = {
  id?: string;
  _id?: string;
  name: string;
  code: string;
  classId?: string;
};

const DAY_OPTIONS: { value: DayOfWeek; label: string }[] = [
  { value: "sunday", label: "Sunday" },
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
];

const deriveClassOptions = (classes: RawClass[]): RoutineClassOption[] => {
  const byId = new Map<string, RawClass>();
  classes.forEach((row) => {
    const id = row.id ?? row._id ?? "";
    if (id) byId.set(id, row);
  });

  return classes.map((row) => {
    const id = row.id ?? row._id ?? "";
    const parent = row.parentClass;
    let className = row.name;
    let sectionName = "—";
    let parentClassId: string | undefined;

    if (parent) {
      if (typeof parent === "string") {
        const parentRow = byId.get(parent);
        className = parentRow?.name || "Class";
        sectionName = row.name;
        parentClassId = parent;
      } else {
        className = parent.name || "Class";
        sectionName = row.name;
        parentClassId = parent.id ?? parent._id;
      }
    }

    return {
      id,
      className,
      sectionName,
      parentClassId,
    };
  });
};

export function ClassRoutineView() {
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [slotSheetOpen, setSlotSheetOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<RoutineSlot | null>(null);
  const [copyDayOpen, setCopyDayOpen] = useState(false);
  const [copyFromDay, setCopyFromDay] = useState<DayOfWeek | null>(null);
  const [copyToDays, setCopyToDays] = useState<Set<DayOfWeek>>(new Set());
  const [pendingConflict, setPendingConflict] = useState<{
    day: DayOfWeek;
    slotId: string;
    subjectId?: string;
    teacherId?: string;
    conflicts: RoutineConflict[];
  } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const { data: schoolBrand } = useSchoolBrand();

  const { data: classesData, isLoading: classesLoading } = useQuery({
    queryKey: ["routine-class-options"],
    queryFn: () => classApi.getAll({ isActive: true }) as Promise<{ classes: RawClass[] }>,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { data: subjectsData } = useQuery({
    queryKey: ["routine-subject-options"],
    queryFn: () => subjectApi.getAll({ isActive: true }) as Promise<{ subjects: RawSubject[] }>,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { data: teachersData } = useTeachers();
  const { selectedYear } = useAcademicYearContext();

  const classOptions = useMemo(
    () => deriveClassOptions(classesData?.classes ?? []),
    [classesData]
  );

  const selectedOption = classOptions.find((o) => o.id === selectedOptionId) ?? null;

  // Class.academicYear is a legacy column left blank by the current
  // Course-based class model (see course.repo.ts) — the real academic
  // year for a routine comes from the school-wide year switcher instead.
  const academicYear = selectedYear?.title ?? "";

  const identity: RoutineIdentity | null = selectedOption && academicYear
    ? {
        classId: selectedOption.parentClassId ?? selectedOption.id,
        sectionId: selectedOption.parentClassId ? selectedOption.id : undefined,
        academicYear,
      }
    : null;

  const { data: routine, isLoading: routineLoading } = useRoutine(
    identity ?? { classId: "", academicYear: "" },
    Boolean(identity)
  );

  const ensureRoutine = useEnsureRoutine();
  const upsertPeriods = useUpsertPeriods(identity ?? { classId: "", academicYear: "" });
  const copyDay = useCopyDay(identity ?? { classId: "", academicYear: "" });

  const classSelectOptions: SearchSelectOption[] = classOptions.map((o) => ({
    value: o.id,
    label: formatClassLabel(o.className, o.sectionName),
  }));

  const subjectsForSelectedClass = useMemo(() => {
    const all = subjectsData?.subjects ?? [];
    if (!selectedOption) return [];
    return all.filter(
      (s) => s.classId === selectedOption.id || s.classId === selectedOption.parentClassId
    );
  }, [subjectsData, selectedOption]);

  const teacherOptions = useMemo(
    () => (teachersData?.users ?? []).map((u) => ({ id: u.id, fullname: u.fullname })),
    [teachersData]
  );

  const subjectOptionsForGrid = useMemo(
    () =>
      subjectsForSelectedClass.map((s) => ({
        id: s.id ?? s._id ?? "",
        name: s.name,
        code: s.code,
        classId: s.classId ?? "",
      })),
    [subjectsForSelectedClass]
  );

  const classRoutineData = useMemo(() => {
    if (!routine || !selectedOption || !schoolBrand) return null;
    return mapRoutineToClassRoutineData({
      school: schoolBrand,
      classLabel: selectedOption.className,
      sectionLabel: selectedOption.parentClassId ? selectedOption.sectionName : null,
      academicYear,
      effectiveFrom: routine.effectiveFrom,
      slots: routine.slots,
      periods: routine.periods,
    });
  }, [routine, selectedOption, schoolBrand, academicYear]);

  const handleCreateRoutine = useCallback(async () => {
    if (!identity) return;
    try {
      await ensureRoutine.mutateAsync({
        ...identity,
        effectiveFrom: new Date().toISOString().slice(0, 10),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create routine");
    }
  }, [ensureRoutine, identity]);

  const writeCell = useCallback(
    async (
      day: DayOfWeek,
      slotId: string,
      subjectId: string | undefined,
      teacherId: string | undefined,
      acknowledgeConflicts: boolean
    ) => {
      if (!routine) return;
      const result = await upsertPeriods.mutateAsync({
        routineId: routine.id,
        data: {
          periods: [{ slotId, dayOfWeek: day, subjectId: subjectId || null, teacherId: teacherId || null }],
          acknowledgeConflicts,
        },
      });
      return result;
    },
    [routine, upsertPeriods]
  );

  const handleCellChange = useCallback(
    async (day: DayOfWeek, slotId: string, patch: { subjectId?: string; teacherId?: string }) => {
      if (!routine) return;
      // The cell only reports the field the user actually touched — merge it
      // onto the existing cell's other field so we never silently clear the
      // one the user didn't touch.
      const existing = routine.periods.find((p) => p.slotId === slotId && p.dayOfWeek === day);
      const nextSubjectId = patch.subjectId !== undefined ? patch.subjectId : existing?.subjectId ?? undefined;
      const nextTeacherId = patch.teacherId !== undefined ? patch.teacherId : existing?.teacherId ?? undefined;

      try {
        await writeCell(day, slotId, nextSubjectId, nextTeacherId, false);
      } catch (error) {
        if (error instanceof ApiClientError && error.statusCode === 409) {
          const conflicts = (error.details as { conflicts?: RoutineConflict[] } | undefined)?.conflicts ?? [];
          setPendingConflict({ day, slotId, subjectId: nextSubjectId, teacherId: nextTeacherId, conflicts });
          return;
        }
        toast.error(error instanceof Error ? error.message : "Failed to save");
      }
    },
    [routine, writeCell]
  );

  const handleConfirmConflict = useCallback(async () => {
    if (!pendingConflict) return;
    try {
      await writeCell(
        pendingConflict.day,
        pendingConflict.slotId,
        pendingConflict.subjectId,
        pendingConflict.teacherId,
        true
      );
      toast.success("Saved despite conflict");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setPendingConflict(null);
    }
  }, [pendingConflict, writeCell]);

  const handleAddSlot = useCallback(() => {
    setEditingSlot(null);
    setSlotSheetOpen(true);
  }, []);

  const handleEditSlot = useCallback(
    (slotId: string) => {
      const slot = routine?.slots.find((s) => s.id === slotId) ?? null;
      setEditingSlot(slot);
      setSlotSheetOpen(true);
    },
    [routine]
  );

  const handleOpenCopyDay = useCallback((day: DayOfWeek) => {
    setCopyFromDay(day);
    setCopyToDays(new Set());
    setCopyDayOpen(true);
  }, []);

  const handleConfirmCopyDay = useCallback(async () => {
    if (!routine || !copyFromDay || copyToDays.size === 0) return;
    try {
      await copyDay.mutateAsync({
        routineId: routine.id,
        data: { fromDay: copyFromDay, toDays: Array.from(copyToDays) },
      });
      toast.success(`Copied ${copyFromDay} to ${copyToDays.size} day(s)`);
      setCopyDayOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to copy day");
    }
  }, [routine, copyFromDay, copyToDays, copyDay]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[280px] flex-1 space-y-1.5">
            <Label className="text-xs text-gray-500">Class / Section</Label>
            <SearchSelect
              value={selectedOptionId}
              onChange={setSelectedOptionId}
              options={classSelectOptions}
              placeholder={classesLoading ? "Loading classes…" : "Search class or section…"}
              emptyLabel="No classes found"
            />
          </div>
        </div>
      </Card>

      {!selectedOption && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-gray-500">
          <CalendarClock className="h-8 w-8 text-gray-300" />
          Pick a class or section above to view or build its routine.
        </div>
      )}

      {selectedOption && !academicYear && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-gray-500">
          <CalendarClock className="h-8 w-8 text-gray-300" />
          No academic year is selected. Pick one from the year switcher above to build a routine.
        </div>
      )}

      {selectedOption && academicYear && routineLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      )}

      {selectedOption && academicYear && !routineLoading && !routine && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm text-gray-500">
            No routine exists yet for {selectedOption.className}
            {selectedOption.parentClassId ? ` — ${selectedOption.sectionName}` : ""} (
            {academicYear}).
          </p>
          <Button onClick={handleCreateRoutine} disabled={ensureRoutine.isPending}>
            {ensureRoutine.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            Create routine
          </Button>
        </div>
      )}

      {selectedOption && routine && identity && (
        <>
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={!classRoutineData}
              onClick={() => setPrintOpen(true)}
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
          </div>
          <RoutineGrid
            routine={routine}
            subjects={subjectOptionsForGrid}
            teachers={teacherOptions}
            conflicts={pendingConflict?.conflicts ?? []}
            onCellChange={handleCellChange}
            onAddSlot={handleAddSlot}
            onEditSlot={handleEditSlot}
            onCopyDay={handleOpenCopyDay}
          />
        </>
      )}

      {classRoutineData && (
        <PrintPreviewDialog
          open={printOpen}
          onOpenChange={setPrintOpen}
          kind="classRoutine"
          data={classRoutineData}
        />
      )}

      {routine && identity && (
        <SlotEditorSheet
          open={slotSheetOpen}
          onOpenChange={setSlotSheetOpen}
          routineId={routine.id}
          identity={identity}
          slot={editingSlot}
        />
      )}

      <AlertDialog open={Boolean(pendingConflict)} onOpenChange={(open) => !open && setPendingConflict(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Scheduling conflict</AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              {pendingConflict?.conflicts.map((c, i) => (
                <p key={i}>{c.message}</p>
              ))}
              <p>Save anyway?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingConflict(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmConflict}>Save anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={copyDayOpen} onOpenChange={setCopyDayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy {copyFromDay}&apos;s periods</DialogTitle>
            <DialogDescription>
              Choose which other days should get {copyFromDay}&apos;s subjects and teachers. This
              overwrites whatever is already on the target days.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 py-2">
            {DAY_OPTIONS.filter((d) => d.value !== copyFromDay).map((d) => (
              <label key={d.value} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={copyToDays.has(d.value)}
                  onCheckedChange={(checked) => {
                    setCopyToDays((prev) => {
                      const next = new Set(prev);
                      if (checked === true) next.add(d.value);
                      else next.delete(d.value);
                      return next;
                    });
                  }}
                />
                {d.label}
              </label>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCopyDayOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmCopyDay} disabled={copyToDays.size === 0 || copyDay.isPending}>
              {copyDay.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Copy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
