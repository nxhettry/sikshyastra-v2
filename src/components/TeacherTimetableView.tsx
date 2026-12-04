"use client";

import { useMemo } from "react";
import { Printer, CalendarX } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  TeacherTimetable,
  TeacherTimetablePeriod,
} from "@/service/routine/api";
import { cn } from "@/lib/utils";

const DAY_LABELS: Record<string, string> = {
  sunday: "Sunday",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
};

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

interface TeacherTimetableViewProps {
  timetable?: TeacherTimetable;
  isLoading?: boolean;
  /** Shown in the printed header; falls back to the timetable's own name. */
  title?: string;
}

export function TeacherTimetableView({
  timetable,
  isLoading,
  title,
}: TeacherTimetableViewProps) {
  const { rows, days } = useMemo(() => {
    if (!timetable) return { rows: [], days: [] as string[] };

    const timeKeys = new Map<string, { startTime: string; endTime: string }>();
    for (const day of timetable.days) {
      for (const period of day.periods) {
        const key = `${period.startTime}-${period.endTime}`;
        if (!timeKeys.has(key)) {
          timeKeys.set(key, {
            startTime: period.startTime,
            endTime: period.endTime,
          });
        }
      }
    }

    const sortedRows = Array.from(timeKeys.values()).sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    );

    const periodByDayTime = new Map<string, TeacherTimetablePeriod>();
    for (const day of timetable.days) {
      for (const period of day.periods) {
        periodByDayTime.set(
          `${day.day}|${period.startTime}-${period.endTime}`,
          period,
        );
      }
    }

    return {
      rows: sortedRows.map((slot) => ({
        ...slot,
        cells: timetable.days.map((day) =>
          periodByDayTime.get(
            `${day.day}|${slot.startTime}-${slot.endTime}`,
          ),
        ),
      })),
      days: timetable.days.map((day) => day.day),
    };
  }, [timetable]);

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Loading timetable…
      </div>
    );
  }

  if (!timetable || rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-200 py-12 text-center dark:border-gray-700">
        <CalendarX className="h-8 w-8 text-gray-400" />
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
          No periods assigned
        </p>
        <p className="max-w-sm text-xs text-gray-500 dark:text-gray-400">
          This teacher isn&apos;t assigned to any class routine periods yet.
          Assign them in a class routine to build their timetable.
        </p>
      </div>
    );
  }

  const heading = title || `${timetable.teacherName || "Teacher"} — Weekly Timetable`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {heading}
        </h3>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          Print
        </Button>
      </div>

      <div
        id="teacher-timetable-print"
        className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700"
      >
        <div className="hidden px-4 pt-4 text-base font-semibold print:block">
          {heading}
        </div>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800">
              <th className="border-b border-r border-gray-200 px-3 py-2 text-left font-medium text-gray-600 dark:border-gray-700 dark:text-gray-300">
                Time
              </th>
              {days.map((day) => (
                <th
                  key={day}
                  className="border-b border-r border-gray-200 px-3 py-2 text-left font-medium text-gray-600 last:border-r-0 dark:border-gray-700 dark:text-gray-300"
                >
                  {DAY_LABELS[day] ?? day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.startTime}-${row.endTime}`}>
                <td className="whitespace-nowrap border-b border-r border-gray-200 px-3 py-2 align-top text-xs font-medium text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  {row.startTime} – {row.endTime}
                </td>
                {row.cells.map((cell, index) => (
                  <td
                    key={`${row.startTime}-${days[index]}`}
                    className={cn(
                      "border-b border-r border-gray-200 px-3 py-2 align-top last:border-r-0 dark:border-gray-700",
                      cell?.isBreak && "bg-amber-50 dark:bg-amber-950/20",
                    )}
                  >
                    {!cell ? (
                      <span className="text-gray-300 dark:text-gray-600">—</span>
                    ) : cell.isBreak ? (
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                        {cell.breakType
                          ? cell.breakType.charAt(0).toUpperCase() +
                            cell.breakType.slice(1)
                          : "Break"}
                      </span>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {cell.subjectName || "—"}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {cell.className}
                          {cell.sectionName ? ` (${cell.sectionName})` : ""}
                        </p>
                        {cell.roomNumber && (
                          <p className="text-[11px] text-gray-400 dark:text-gray-500">
                            Room {cell.roomNumber}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
