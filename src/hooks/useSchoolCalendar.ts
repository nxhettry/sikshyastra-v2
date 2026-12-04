"use client";

import { useCallback, useMemo, useState } from "react";
import { type DayKey, isInRange, todayKey } from "@/lib/calendar";
import { groupEventsByDay } from "@/lib/calendar-events";
import type { CalendarEventType } from "@/service/calendar/api";
import { useCalendarEvents } from "./useCalendarEvents";
import { useMonthPeriod } from "./useMonthPeriod";

/**
 * A month of the school calendar: its events, per-day lookup, and the day the
 * viewer picked. The agenda shows the picked day, or the whole month when no
 * day in this month is picked.
 */
export const useSchoolCalendar = () => {
  const period = useMonthPeriod();
  const today = todayKey();
  const { data, isLoading, isFetching, error } = useCalendarEvents(period.range);
  const [selectedDay, setSelectedDay] = useState<DayKey | null>(null);
  const [typeFilter, setTypeFilter] = useState<CalendarEventType | null>(null);

  const events = useMemo(
    () => (data?.events ?? []).filter((event) => !typeFilter || event.type === typeFilter),
    [data, typeFilter],
  );
  const eventsByDay = useMemo(() => groupEventsByDay(events, period.range), [events, period.range]);

  const activeDay = selectedDay && isInRange(selectedDay, period.range) ? selectedDay : null;
  const agenda = useMemo(() => (activeDay ? eventsByDay.get(activeDay) ?? [] : events), [activeDay, eventsByDay, events]);

  const toggleDay = useCallback((key: DayKey) => setSelectedDay((prev) => (prev === key ? null : key)), []);
  const clearDay = useCallback(() => setSelectedDay(null), []);

  return {
    period,
    today,
    events,
    eventsByDay,
    agenda,
    activeDay,
    toggleDay,
    clearDay,
    typeFilter,
    setTypeFilter,
    isLoading,
    isFetching,
    error: error as Error | null,
  };
};
