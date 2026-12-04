"use client";

import { type CalendarSystem, DEFAULT_CALENDAR_SYSTEM, isCalendarSystem } from "@/lib/calendar";
import { useAuth } from "./useAuth";

/** The school's calendar (AD/BS), delivered with the current user so every role sees it. */
export const useCalendarSystem = (): CalendarSystem => {
  const { user } = useAuth();
  const system = user?.calendarSystem;
  return isCalendarSystem(system) ? system : DEFAULT_CALENDAR_SYSTEM;
};
