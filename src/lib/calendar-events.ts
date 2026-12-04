import { type DayKey, type DayRange, addDays } from "@/lib/calendar";
import type { CalendarEvent, CalendarEventType } from "@/service/calendar/api";

export const EVENT_TYPE_META: Record<
  CalendarEventType,
  { label: string; dot: string; chip: string }
> = {
  holiday: {
    label: "Holiday",
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900",
  },
  event: {
    label: "Event",
    dot: "bg-blue-500",
    chip: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
  },
  exam: {
    label: "Exam",
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900",
  },
  other: {
    label: "Other",
    dot: "bg-gray-400",
    chip: "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700",
  },
};

/** Every day of the event that falls inside the range. */
export const eventDaysIn = (event: Pick<CalendarEvent, "startDate" | "endDate">, range: DayRange): DayKey[] => {
  const days: DayKey[] = [];
  const first = event.startDate > range.from ? event.startDate : range.from;
  const last = event.endDate < range.to ? event.endDate : range.to;
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
};

export const groupEventsByDay = (events: readonly CalendarEvent[], range: DayRange) => {
  const byDay = new Map<DayKey, CalendarEvent[]>();
  for (const event of events) {
    for (const day of eventDaysIn(event, range)) {
      const bucket = byDay.get(day);
      if (bucket) bucket.push(event);
      else byDay.set(day, [event]);
    }
  }
  return byDay;
};

/**
 * Which classes a holiday must target to count:
 * - "school": only whole-school holidays (staff);
 * - "visible": every holiday the API returned (it already scoped them to a learner);
 * - a list of class/section ids: whole-school holidays plus those targeting any of them.
 */
export type HolidayScope = "school" | "visible" | readonly string[];

const appliesTo = (event: CalendarEvent, scope: HolidayScope) => {
  if (event.classIds.length === 0 || scope === "visible") return true;
  if (scope === "school") return false;
  return event.classIds.some((id) => scope.includes(id));
};

export const buildHolidaySet = (
  events: readonly CalendarEvent[],
  range: DayRange,
  scope: HolidayScope,
): Set<DayKey> => {
  const days = new Set<DayKey>();
  for (const event of events) {
    if (event.type !== "holiday" || !appliesTo(event, scope)) continue;
    eventDaysIn(event, range).forEach((day) => days.add(day));
  }
  return days;
};

export const formatEventSpan = (event: Pick<CalendarEvent, "startDate" | "endDate">, format: (key: DayKey) => string) =>
  event.startDate === event.endDate ? format(event.startDate) : `${format(event.startDate)} – ${format(event.endDate)}`;
