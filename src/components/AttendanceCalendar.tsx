"use client";

import { memo, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type CalendarSystem,
  type DayKey,
  type MonthRef,
  WEEKDAY_SHORT_NAMES,
  dayOfMonth,
  formatDayInline,
  formatMonth,
  formatRange,
  monthMatrix,
  monthRange,
  otherSystem,
  todayKey,
} from "@/lib/calendar";
import type { CalendarDayStatus } from "@/lib/attendance/stats";
import { cn } from "@/lib/utils";

interface AttendanceCalendarProps {
  system: CalendarSystem;
  month: MonthRef;
  statusByDay: ReadonlyMap<DayKey, CalendarDayStatus>;
  onShiftMonth: (delta: number) => void;
}

const STATUS_CLASS: Record<CalendarDayStatus, string> = {
  present:
    "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
  absent: "bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
  leave: "bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
  review: "bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
  off: "bg-gray-50 text-gray-400 dark:bg-gray-900 dark:text-gray-600",
};

const LEGEND: Array<{ label: string; dot: string }> = [
  { label: "Present", dot: "bg-emerald-500" },
  { label: "Absent", dot: "bg-rose-500" },
  { label: "Leave", dot: "bg-blue-500" },
  { label: "Needs review", dot: "bg-amber-500" },
  { label: "Saturday / upcoming", dot: "bg-gray-300 dark:bg-gray-600" },
];

interface DayCellProps {
  day: number;
  secondaryDay: number;
  status: CalendarDayStatus | undefined;
  isToday: boolean;
  title: string;
}

const DayCell = memo(function DayCell({ day, secondaryDay, status, isToday, title }: DayCellProps) {
  return (
    <div
      title={title}
      aria-current={isToday ? "date" : undefined}
      className={cn(
        "relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm",
        status ? STATUS_CLASS[status] : "text-gray-700 dark:text-gray-300",
        isToday && "ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-gray-800",
      )}
    >
      <span className="font-medium leading-none">{day}</span>
      <span className="mt-0.5 text-[9px] leading-none opacity-60">{secondaryDay}</span>
    </div>
  );
});

function AttendanceCalendar({ system, month, statusByDay, onShiftMonth }: AttendanceCalendarProps) {
  const today = todayKey();
  const secondary = otherSystem(system);

  const cells = useMemo(
    () =>
      monthMatrix(system, month).map((cell) =>
        cell
          ? {
              ...cell,
              secondaryDay: dayOfMonth(secondary, cell.key),
              title: formatDayInline(system, cell.key),
            }
          : null,
      ),
    [system, secondary, month],
  );

  const spanLabel = useMemo(() => formatRange(secondary, monthRange(system, month)), [system, secondary, month]);

  const handlePrev = useCallback(() => onShiftMonth(-1), [onShiftMonth]);
  const handleNext = useCallback(() => onShiftMonth(1), [onShiftMonth]);

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-5 flex items-center justify-between border-b border-gray-50 dark:border-gray-700">
        <div>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white tracking-tight">{formatMonth(system, month)}</h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{spanLabel}</p>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous month"
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next month"
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 dark:text-gray-400"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-gray-50 dark:border-gray-700">
        {WEEKDAY_SHORT_NAMES.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 p-2 gap-1">
        {cells.map((cell, index) =>
          cell ? (
            <DayCell
              key={cell.key}
              day={cell.day}
              secondaryDay={cell.secondaryDay}
              status={statusByDay.get(cell.key)}
              isToday={cell.key === today}
              title={cell.title}
            />
          ) : (
            <div key={`empty-${index}`} className="aspect-square" />
          ),
        )}
      </div>

      <div className="px-6 py-4 border-t border-gray-50 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500 dark:text-gray-400 justify-center">
        {LEGEND.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full", item.dot)} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(AttendanceCalendar);
