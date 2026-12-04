"use client";

import { memo } from "react";
import { CalendarDays } from "lucide-react";
import { type CalendarSystem, type DayKey, formatDayInline } from "@/lib/calendar";
import { EVENT_TYPE_META } from "@/lib/calendar-events";
import { CALENDAR_EVENT_TYPES, type CalendarEvent, type CalendarEventType } from "@/service/calendar/api";
import { cn } from "@/lib/utils";
import { CalendarEventItem } from "./CalendarEventItem";

interface EventTypeFilterProps {
  value: CalendarEventType | null;
  onChange: (value: CalendarEventType | null) => void;
}

const chipClass = (active: boolean) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors",
    active
      ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300",
  );

/** "All / Holiday / Event / Exam / Other" chips; doubles as the colour legend. */
export const EventTypeFilter = memo(function EventTypeFilter({ value, onChange }: EventTypeFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by type">
      <button type="button" className={chipClass(value === null)} onClick={() => onChange(null)}>
        All
      </button>
      {CALENDAR_EVENT_TYPES.map((type) => (
        <button key={type} type="button" className={chipClass(value === type)} onClick={() => onChange(type)}>
          <span className={cn("h-2 w-2 rounded-full", EVENT_TYPE_META[type].dot)} aria-hidden />
          {EVENT_TYPE_META[type].label}
        </button>
      ))}
    </div>
  );
});

interface CalendarAgendaProps {
  events: CalendarEvent[];
  system: CalendarSystem;
  monthLabel: string;
  activeDay: DayKey | null;
  onClearDay: () => void;
  isLoading: boolean;
  classLabel?: (id: string) => string;
  onEdit?: (event: CalendarEvent) => void;
  onDelete?: (event: CalendarEvent) => void;
}

export const CalendarAgenda = memo(function CalendarAgenda({
  events,
  system,
  monthLabel,
  activeDay,
  onClearDay,
  isLoading,
  classLabel,
  onEdit,
  onDelete,
}: CalendarAgendaProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {activeDay ? formatDayInline(system, activeDay) : `This month · ${monthLabel}`}
        </h3>
        {activeDay && (
          <button onClick={onClearDay} className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Show whole month
          </button>
        )}
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center dark:border-gray-700">
          <CalendarDays className="mx-auto h-6 w-6 text-gray-400" />
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {activeDay ? "Nothing on this day." : "No holidays or events this month."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {events.map((event) => (
            <CalendarEventItem
              key={event.id}
              event={event}
              system={system}
              classLabel={classLabel}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
});
