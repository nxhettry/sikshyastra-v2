"use client";

import { memo, useCallback, useMemo } from "react";
import { AlertTriangle, Copy, Plus, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoutinePeriodCell } from "./RoutinePeriodCell";
import type { SearchSelectOption } from "@/components/SearchSelect";
import type {
  ClassRoutine,
  DayOfWeek,
  RoutineConflict,
} from "@/service/routine/api";
import type { RoutineSubjectOption, RoutineTeacherOption } from "./types";

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
];

type Props = {
  routine: ClassRoutine;
  subjects: RoutineSubjectOption[];
  teachers: RoutineTeacherOption[];
  conflicts: RoutineConflict[];
  onCellChange: (
    day: DayOfWeek,
    slotId: string,
    patch: { subjectId?: string; teacherId?: string }
  ) => void;
  onAddSlot: () => void;
  onEditSlot: (slotId: string) => void;
  onCopyDay: (day: DayOfWeek) => void;
};

function RoutineGridInner({
  routine,
  subjects,
  teachers,
  conflicts,
  onCellChange,
  onAddSlot,
  onEditSlot,
  onCopyDay,
}: Props) {
  // Built once per load, not once per cell — every cell in every row reuses
  // the exact same options array reference (memoized), so a single cell
  // edit only re-renders that one cell, never the 42+ others.
  const subjectOptions = useMemo<SearchSelectOption[]>(
    () => subjects.map((s) => ({ value: s.id, label: s.name, chip: s.code })),
    [subjects]
  );
  const teacherOptions = useMemo<SearchSelectOption[]>(
    () => teachers.map((t) => ({ value: t.id, label: t.fullname })),
    [teachers]
  );

  const periodsByKey = useMemo(() => {
    const map = new Map<string, (typeof routine.periods)[number]>();
    routine.periods.forEach((p) => map.set(`${p.dayOfWeek}:${p.slotId}`, p));
    return map;
  }, [routine.periods]);

  // Cell-level, not day-level: RoutineConflict carries the exact slotId the
  // conflict belongs to, so only that one cell gets flagged.
  const conflictCellKeys = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => set.add(`${c.dayOfWeek}:${c.slotId}`));
    return set;
  }, [conflicts]);

  const conflictDays = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => set.add(c.dayOfWeek));
    return set;
  }, [conflicts]);

  const sortedSlots = useMemo(
    () => [...routine.slots].sort((a, b) => a.orderIndex - b.orderIndex),
    [routine.slots]
  );

  const handleCellChange = useCallback(
    (day: DayOfWeek, slotId: string, patch: { subjectId?: string; teacherId?: string }) => {
      onCellChange(day, slotId, patch);
    },
    [onCellChange]
  );

  if (sortedSlots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm text-gray-500">
          No period slots yet — add the class&apos;s bell schedule to start building the routine.
        </p>
        <Button onClick={onAddSlot} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add first period
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 min-w-[100px] border-b bg-gray-50 p-2 text-left text-xs font-medium text-gray-500 dark:bg-gray-900">
              Day
            </th>
            {sortedSlots.map((slot) => (
              <th
                key={slot.id}
                className="min-w-[160px] border-b bg-gray-50 p-2 text-left text-xs font-medium text-gray-500 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between gap-1">
                  <div>
                    <div>{slot.label}</div>
                    <div className="font-normal text-gray-400">
                      {slot.startTime}–{slot.endTime}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => onEditSlot(slot.id)}
                    aria-label={`Edit ${slot.label}`}
                  >
                    <Settings2 className="h-3 w-3" />
                  </Button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map(({ value: day, label }) => (
            <tr key={day}>
              <td className="sticky left-0 z-10 border-b bg-white p-2 align-top text-xs font-medium dark:bg-gray-950">
                <div className="flex items-center gap-1.5">
                  {label}
                  {conflictDays.has(day) && (
                    <AlertTriangle className="h-3 w-3 text-red-500" />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-1 h-6 w-6"
                  onClick={() => onCopyDay(day)}
                  aria-label={`Copy ${label} to other days`}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </td>
              {sortedSlots.map((slot) => (
                <td key={slot.id} className="border-b p-1 align-top">
                  <RoutinePeriodCell
                    day={day}
                    slot={slot}
                    period={periodsByKey.get(`${day}:${slot.id}`)}
                    subjectOptions={subjectOptions}
                    teacherOptions={teacherOptions}
                    hasConflict={conflictCellKeys.has(`${day}:${slot.id}`)}
                    onChange={handleCellChange}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between border-t p-2">
        <Badge variant="outline" className="text-xs">
          {sortedSlots.length} period{sortedSlots.length === 1 ? "" : "s"}
        </Badge>
        <Button variant="outline" size="sm" onClick={onAddSlot}>
          <Plus className="mr-1 h-4 w-4" />
          Add period
        </Button>
      </div>
    </div>
  );
}

export const RoutineGrid = memo(RoutineGridInner);
