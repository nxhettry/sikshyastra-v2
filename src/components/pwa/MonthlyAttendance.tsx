"use client";

import { memo, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MonthPeriod } from "@/hooks/useMonthPeriod";
import {
  WEEKDAY_SHORT_NAMES,
  dayOfMonth,
  formatDayInline,
  monthMatrix,
  otherSystem,
  todayKey,
} from "@/lib/calendar";
import { classifyDay, type DayKind } from "@/lib/attendance/days";
import { buildPresenceStats, presentDayKeys } from "@/lib/attendance/stats";
import { useHolidayKeys } from "@/hooks/useCalendarEvents";
import { cn } from "@/lib/utils";

interface MonthlyAttendanceProps {
  period: MonthPeriod;
  /** Punches for the period; a day with any punch counts as present. */
  logs: readonly { timestamp: string }[];
  isLoading: boolean;
}

const CARD = "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl";

function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
        ))}
      </div>
      <div className="h-64 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
    </div>
  );
}

interface DayCellProps {
  day: number;
  secondaryDay: number;
  kind: DayKind;
  isPresent: boolean;
  isToday: boolean;
  title: string;
}

const DayCell = memo(function DayCell({ day, secondaryDay, kind, isPresent, isToday, title }: DayCellProps) {
  return (
    <div
      title={title}
      className={cn(
        "aspect-square rounded-lg flex flex-col items-center justify-center font-medium",
        kind === "upcoming" && "text-gray-300 dark:text-gray-700",
        kind === "weekend" && !isPresent && "text-gray-400 dark:text-gray-600 bg-gray-50 dark:bg-gray-800/60",
        kind === "holiday" && !isPresent && "text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30",
        isPresent && "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400",
        kind === "school" && !isPresent && "bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400",
        isToday && "ring-2 ring-blue-500 ring-offset-1",
      )}
    >
      <span className="text-[11px] leading-none">{day}</span>
      <span className="text-[8px] leading-none opacity-60 mt-0.5">{secondaryDay}</span>
    </div>
  );
});

/** Month stepper, tallies and calendar for the student/guardian apps, in the school's calendar. */
export function MonthlyAttendance({ period, logs, isLoading }: MonthlyAttendanceProps) {
  const { system, month, range, label, spanLabel, isCurrent, shift } = period;
  const today = todayKey();
  const secondary = otherSystem(system);

  const presentDays = useMemo(() => presentDayKeys(logs), [logs]);
  // The calendar API already limits a student/guardian to their classes' holidays.
  const holidays = useHolidayKeys(range, "visible");

  const stats = useMemo(
    () => buildPresenceStats(presentDays, range, today, holidays),
    [presentDays, range, today, holidays],
  );

  const cells = useMemo(
    () =>
      monthMatrix(system, month).map((cell) =>
        cell
          ? {
              ...cell,
              secondaryDay: dayOfMonth(secondary, cell.key),
              kind: classifyDay(cell.key, today, holidays),
              title: formatDayInline(system, cell.key),
            }
          : null,
      ),
    [system, secondary, month, today, holidays],
  );

  const handlePrev = useCallback(() => shift(-1), [shift]);
  const handleNext = useCallback(() => shift(1), [shift]);

  return (
    <div className="space-y-4">
      <div className={cn(CARD, "flex items-center justify-between px-4 py-3")}>
        <Button variant="ghost" size="icon" onClick={handlePrev} className="h-8 w-8" aria-label="Previous month">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
          <p className="text-[11px] text-gray-400 dark:text-gray-500">{spanLabel}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleNext}
          disabled={isCurrent}
          className="h-8 w-8"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <Skeleton />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className={cn(CARD, "p-3 text-center")}>
              <p
                className={cn(
                  "text-2xl font-bold",
                  stats.rate >= 75 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
                )}
              >
                {stats.rate}%
              </p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Rate</p>
            </div>
            <div className={cn(CARD, "p-3 text-center")}>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.present}</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Present</p>
            </div>
            <div className={cn(CARD, "p-3 text-center")}>
              <p className="text-2xl font-bold text-red-500 dark:text-red-400">{stats.absent}</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">Absent</p>
            </div>
          </div>

          <div className={cn(CARD, "p-4")}>
            <div className="grid grid-cols-7 mb-2">
              {WEEKDAY_SHORT_NAMES.map((weekday) => (
                <div key={weekday} className="text-center text-[10px] font-medium text-gray-400 dark:text-gray-500 py-1">
                  {weekday}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, index) =>
                cell ? (
                  <DayCell
                    key={cell.key}
                    day={cell.day}
                    secondaryDay={cell.secondaryDay}
                    kind={cell.kind}
                    isPresent={presentDays.has(cell.key)}
                    isToday={cell.key === today}
                    title={cell.title}
                  />
                ) : (
                  <div key={`empty-${index}`} />
                ),
              )}
            </div>
            <div className="flex items-center gap-4 mt-4 justify-center text-[10px] text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-green-200 dark:bg-green-900" /> Present
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-red-100 dark:bg-red-900/30" /> Absent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-gray-100 dark:bg-gray-800" /> Saturday
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-rose-100 dark:bg-rose-950" /> Holiday
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
