"use client";

import { memo, useCallback, useMemo } from "react";
import { AlertTriangle, CalendarX2, Printer, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { HOLIDAY_LABEL, HOLIDAY_VALUE, isHoliday } from "./constants";
import { ScheduleCell } from "./ScheduleCell";
import type { ClassSection, ScheduleMap, Subject } from "./types";
import { formatClassLabel, isDuplicateSection } from "@/lib/class-label";
import { formatLongDate } from "./utils";

type ConflictSummary = {
  conflictCells: Set<string>;
  conflictRows: Array<{ classId: string; subjectId: string; count: number }>;
};

type Props = {
  scheduleDates: string[];
  selectedClasses: ClassSection[];
  subjects: Subject[];
  schedule: ScheduleMap;
  onCellChange: (classSectionId: string, date: string, subjectId: string) => void;
  conflictSummary: ConflictSummary;
  missingCount: number;
  classSections: ClassSection[];
  onPrintClass?: (classItem: ClassSection) => void;
};

// All-subjects fallback list, deduped by id. Used when a row has no subjects
// linked to its specific class — better to show every subject than to leave
// the user with only the Holiday option.
const buildAllSubjects = (subjects: Subject[]): Subject[] => {
  const seen = new Set<string>();
  const out: Subject[] = [];
  subjects.forEach((subject) => {
    if (!subject.id || seen.has(subject.id)) return;
    seen.add(subject.id);
    out.push(subject);
  });
  return out;
};

function ScheduleBuilderStepInner({
  scheduleDates,
  selectedClasses,
  subjects,
  schedule,
  onCellChange,
  conflictSummary,
  missingCount,
  classSections,
  onPrintClass,
}: Props) {
  // Pre-index subjects by their owning class id so each cell can pull its
  // class's subject list in O(1) without rescanning the full list per render.
  const subjectsByClassId = useMemo(() => {
    const map = new Map<string, Subject[]>();
    subjects.forEach((subject) => {
      if (!subject.classId) return;
      const list = map.get(subject.classId);
      if (list) {
        list.push(subject);
      } else {
        map.set(subject.classId, [subject]);
      }
    });
    return map;
  }, [subjects]);

  // Memoized "every subject" fallback — handed to rows that don't have any
  // class-linked subjects so the dropdown is never empty.
  const allSubjects = useMemo(() => buildAllSubjects(subjects), [subjects]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="outline">
          <Save className="h-3 w-3" />
          Auto-save enabled
        </Badge>
        {conflictSummary.conflictRows.length > 0 && (
          <Badge variant="destructive">
            <AlertTriangle className="h-3 w-3" />
            {conflictSummary.conflictRows.length} conflicts
          </Badge>
        )}
        {missingCount > 0 ? (
          <Badge variant="secondary">{missingCount} slots missing</Badge>
        ) : (
          <Badge variant="default">All slots filled</Badge>
        )}
        <p className="text-xs text-gray-500">
          Columns are generated automatically from the exam start and end dates.
        </p>
      </div>

      {scheduleDates.length === 0 ? (
        <Card className="border-dashed p-6 text-sm text-gray-500">
          Pick a start and end date in step 1 to generate exam day columns.
        </Card>
      ) : selectedClasses.length === 0 ? (
        <Card className="border-dashed p-6 text-sm text-gray-500">
          Pick at least one class & section in step 1 to build the schedule.
        </Card>
      ) : (
        <div className="overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="min-w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-20 bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="sticky left-0 z-30 w-48 border-b border-r border-gray-200 bg-gray-50 px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
                  Class / Section
                </th>
                {scheduleDates.map((date) => (
                  <th
                    key={date}
                    className="min-w-[180px] border-b border-gray-200 bg-gray-50 px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
                  >
                    {formatLongDate(date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selectedClasses.map((classItem) => (
                <ScheduleRow
                  key={classItem.id}
                  classItem={classItem}
                  scheduleDates={scheduleDates}
                  schedule={schedule}
                  subjectsByClassId={subjectsByClassId}
                  allSubjects={allSubjects}
                  conflictCells={conflictSummary.conflictCells}
                  onCellChange={onCellChange}
                  onPrintClass={onPrintClass}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {conflictSummary.conflictRows.length > 0 && (
        <Card className="space-y-2 border-dashed p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-600">
            <AlertTriangle className="h-4 w-4" />
            Conflict warnings
          </div>
          <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
            {conflictSummary.conflictRows.slice(0, 4).map((conflict) => {
              const classInfo = classSections.find((item) => item.id === conflict.classId);
              const subjectLabel = isHoliday(conflict.subjectId)
                ? HOLIDAY_LABEL
                : subjects.find((item) => item.id === conflict.subjectId)?.name || "Subject";
              return (
                <p key={`${conflict.classId}-${conflict.subjectId}`}>
                  {classInfo ? formatClassLabel(classInfo.className, classInfo.sectionName) : ""}: {subjectLabel} appears{" "}
                  {conflict.count} times.
                </p>
              );
            })}
            {conflictSummary.conflictRows.length > 4 && (
              <p>+{conflictSummary.conflictRows.length - 4} more conflicts</p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

type ScheduleRowProps = {
  classItem: ClassSection;
  scheduleDates: string[];
  schedule: ScheduleMap;
  subjectsByClassId: Map<string, Subject[]>;
  allSubjects: Subject[];
  conflictCells: Set<string>;
  onCellChange: (classSectionId: string, date: string, subjectId: string) => void;
  onPrintClass?: (classItem: ClassSection) => void;
};

function ScheduleRowInner({
  classItem,
  scheduleDates,
  schedule,
  subjectsByClassId,
  allSubjects,
  conflictCells,
  onCellChange,
  onPrintClass,
}: ScheduleRowProps) {
  // Subject options for THIS class. Subjects may be attached to either the
  // section row itself OR to its parent class — union both, de-dupe by id.
  // If neither bucket has anything (subjects exist in the system but none are
  // linked to this class), fall back to *all* subjects so the user is never
  // stuck with only the Holiday option.
  const cellOptions = useMemo(() => {
    const seen = new Set<string>();
    const merged: Subject[] = [];
    const pushAll = (list: Subject[] | undefined) => {
      if (!list) return;
      list.forEach((subject) => {
        if (seen.has(subject.id)) return;
        seen.add(subject.id);
        merged.push(subject);
      });
    };
    pushAll(subjectsByClassId.get(classItem.id));
    if (classItem.parentClassId) {
      pushAll(subjectsByClassId.get(classItem.parentClassId));
    }
    if (merged.length === 0) {
      pushAll(allSubjects);
    }
    const subjectOptions = merged.map((subject) => ({
      value: subject.id,
      label: subject.name,
      // Render the subject code as a tinted chip on the right (was a plain
      // hint before — chip reads as a tag, scans faster across many rows).
      chip: subject.code || undefined,
      keywords: subject.code,
    }));
    return [
      ...subjectOptions,
      {
        value: HOLIDAY_VALUE,
        label: HOLIDAY_LABEL,
        keywords: "holiday off break no exam",
        tone: "holiday" as const,
        chip: "OFF",
        // Visually separate Holiday from the subject list above it.
        dividerBefore: subjectOptions.length > 0,
      },
    ];
  }, [classItem.id, classItem.parentClassId, subjectsByClassId, allSubjects]);

  const classRow = schedule[classItem.id];

  // Stable per-cell change handler — each cell gets its own bound callback so
  // changing one cell does not invalidate every other cell's props.
  const handleCellChange = useCallback(
    (date: string, value: string) => onCellChange(classItem.id, date, value),
    [classItem.id, onCellChange],
  );

  return (
    <tr className="group">
      <td className="sticky left-0 z-10 w-48 border-b border-r border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white">
        <div className="flex items-start justify-between gap-1">
          <div>
            <p>{classItem.className}</p>
            {!isDuplicateSection(classItem.className, classItem.sectionName) && (
              <p className="text-xs text-gray-500">Section {classItem.sectionName}</p>
            )}
          </div>
          {onPrintClass && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              title="Print exam routine for this class"
              onClick={() => onPrintClass(classItem)}
            >
              <Printer className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </td>
      {scheduleDates.map((date) => {
        const value = classRow?.[date] ?? "";
        const conflict = conflictCells.has(`${classItem.id}-${date}`);
        return (
          <td
            key={date}
            className={cn(
              "border-b border-gray-200 px-3 py-2 transition-colors dark:border-gray-700",
              conflict && "bg-red-50 dark:bg-red-950/30",
            )}
          >
            <ScheduleCell
              date={date}
              value={value}
              options={cellOptions}
              invalid={conflict}
              onChange={handleCellChange}
            />
          </td>
        );
      })}
    </tr>
  );
}

const ScheduleRow = memo(ScheduleRowInner);

export const ScheduleBuilderStep = memo(ScheduleBuilderStepInner);

// Re-export so consumers can lift the holiday icon without bouncing through constants.
export { CalendarX2 as HolidayIcon };
