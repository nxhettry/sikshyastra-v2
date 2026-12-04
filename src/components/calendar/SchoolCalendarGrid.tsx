"use client";

import { memo, useCallback, useMemo } from "react";
import {
  type CalendarSystem,
  type DayKey,
  type MonthRef,
  WEEKDAY_SHORT_NAMES,
  dayOfMonth,
  formatDayInline,
  monthMatrix,
  otherSystem,
} from "@/lib/calendar";
import { isWeekend } from "@/lib/attendance/days";
import { EVENT_TYPE_META } from "@/lib/calendar-events";
import type { CalendarEvent } from "@/service/calendar/api";
import { cn } from "@/lib/utils";

const MAX_VISIBLE_EVENTS = 2;

interface DayCellProps {
  dayKey: DayKey;
  day: number;
  secondaryDay: number;
  title: string;
  events: CalendarEvent[] | undefined;
  isToday: boolean;
  isSelected: boolean;
  onSelect: (key: DayKey) => void;
}

const DayCell = memo(function DayCell({
  dayKey,
  day,
  secondaryDay,
  title,
  events,
  isToday,
  isSelected,
  onSelect,
}: DayCellProps) {
  const handleClick = useCallback(() => onSelect(dayKey), [dayKey, onSelect]);
  const isHoliday = !!events?.some((event) => event.type === "holiday");
  const extra = (events?.length ?? 0) - MAX_VISIBLE_EVENTS;
  const label = events?.length ? `${title}: ${events.map((event) => event.title).join(", ")}` : title;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={isSelected}
      className={cn(
        "flex min-h-14 flex-col items-stretch rounded-lg border p-1 text-left transition-colors sm:min-h-20 sm:p-1.5",
        "border-transparent hover:border-gray-300 dark:hover:border-gray-600",
        isWeekend(dayKey) && "bg-gray-50 dark:bg-gray-800/50",
        isHoliday && "bg-rose-50 dark:bg-rose-950/30",
        isSelected && "border-gray-900 dark:border-gray-100",
      )}
    >
      <span className="flex items-baseline justify-between gap-1">
        <span
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold text-gray-900 dark:text-gray-100",
            isHoliday && "text-rose-600 dark:text-rose-400",
            isToday && "bg-blue-600 text-white dark:bg-blue-500 dark:text-white",
          )}
        >
          {day}
        </span>
        <span className="text-[9px] text-gray-400">{secondaryDay}</span>
      </span>
      <span className="mt-0.5 flex flex-1 flex-col gap-0.5 overflow-hidden">
        {events?.slice(0, MAX_VISIBLE_EVENTS).map((event) => (
          <span key={event.id} className="flex items-center gap-1 min-w-0">
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", EVENT_TYPE_META[event.type].dot)} />
            <span className="hidden truncate text-[10px] leading-tight text-gray-700 dark:text-gray-300 sm:inline">
              {event.title}
            </span>
          </span>
        ))}
        {extra > 0 && <span className="text-[10px] text-gray-500">+{extra} more</span>}
      </span>
    </button>
  );
});

interface SchoolCalendarGridProps {
  system: CalendarSystem;
  month: MonthRef;
  eventsByDay: Map<DayKey, CalendarEvent[]>;
  today: DayKey;
  selectedDay: DayKey | null;
  onSelectDay: (key: DayKey) => void;
}

/** A month in the school's calendar with each day's events; Saturdays and holidays are tinted. */
export const SchoolCalendarGrid = memo(function SchoolCalendarGrid({
  system,
  month,
  eventsByDay,
  today,
  selectedDay,
  onSelectDay,
}: SchoolCalendarGridProps) {
  const cells = useMemo(() => {
    const secondary = otherSystem(system);
    return monthMatrix(system, month).map((cell) =>
      cell
        ? { ...cell, secondaryDay: dayOfMonth(secondary, cell.key), title: formatDayInline(system, cell.key) }
        : null,
    );
  }, [system, month]);

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAY_SHORT_NAMES.map((weekday) => (
          <div key={weekday} className="py-1 text-center text-[11px] font-medium text-gray-400 dark:text-gray-500">
            {weekday}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, index) =>
          cell ? (
            <DayCell
              key={cell.key}
              dayKey={cell.key}
              day={cell.day}
              secondaryDay={cell.secondaryDay}
              title={cell.title}
              events={eventsByDay.get(cell.key)}
              isToday={cell.key === today}
              isSelected={cell.key === selectedDay}
              onSelect={onSelectDay}
            />
          ) : (
            <div key={`empty-${index}`} />
          ),
        )}
      </div>
    </div>
  );
});
