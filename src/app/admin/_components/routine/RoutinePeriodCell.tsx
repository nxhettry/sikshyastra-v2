"use client";

import { memo, useCallback } from "react";
import { CoffeeIcon } from "lucide-react";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { cn } from "@/lib/utils";
import type { DayOfWeek, RoutinePeriod, RoutineSlot } from "@/service/routine/api";

type Props = {
  day: DayOfWeek;
  slot: RoutineSlot;
  period?: RoutinePeriod;
  subjectOptions: SearchSelectOption[];
  teacherOptions: SearchSelectOption[];
  hasConflict: boolean;
  onChange: (
    day: DayOfWeek,
    slotId: string,
    patch: { subjectId?: string; teacherId?: string }
  ) => void;
};

function RoutinePeriodCellInner({
  day,
  slot,
  period,
  subjectOptions,
  teacherOptions,
  hasConflict,
  onChange,
}: Props) {
  const handleSubjectChange = useCallback(
    (next: string) => onChange(day, slot.id, { subjectId: next }),
    [day, slot.id, onChange]
  );

  const handleTeacherChange = useCallback(
    (next: string) => onChange(day, slot.id, { teacherId: next }),
    [day, slot.id, onChange]
  );

  if (slot.isBreak) {
    return (
      <div className="flex h-full min-h-[64px] items-center justify-center rounded-md bg-amber-50 text-xs font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
        <CoffeeIcon className="mr-1 h-3 w-3" />
        {slot.label}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-[64px] flex-col gap-1 rounded-md border p-1",
        hasConflict
          ? "border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950/20"
          : "border-transparent"
      )}
    >
      <SearchSelect
        value={period?.subjectId ?? ""}
        onChange={handleSubjectChange}
        options={subjectOptions}
        placeholder="Subject"
        emptyLabel="No subjects"
        size="sm"
      />
      <SearchSelect
        value={period?.teacherId ?? ""}
        onChange={handleTeacherChange}
        options={teacherOptions}
        placeholder="Teacher"
        emptyLabel="No teachers"
        size="sm"
        invalid={hasConflict}
      />
    </div>
  );
}

export const RoutinePeriodCell = memo(RoutinePeriodCellInner);
