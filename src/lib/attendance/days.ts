import { type DayKey, dayOfWeek } from "@/lib/calendar";

/** Saturday is the only weekly holiday in the Nepali school week. */
const WEEKEND_DAYS: ReadonlySet<number> = new Set([6]);

export const isWeekend = (key: DayKey): boolean => WEEKEND_DAYS.has(dayOfWeek(key));

/** Holidays from the school calendar, as day keys (see useHolidayKeys). */
export type HolidaySet = ReadonlySet<DayKey>;

const NO_HOLIDAYS: HolidaySet = new Set();

/**
 * How a day counts towards attendance: a weekend or calendar holiday never
 * does, a day after today hasn't happened yet, and every other day is a
 * school day.
 */
export type DayKind = "weekend" | "holiday" | "upcoming" | "school";

export const classifyDay = (key: DayKey, today: DayKey, holidays: HolidaySet = NO_HOLIDAYS): DayKind => {
  if (isWeekend(key)) return "weekend";
  if (holidays.has(key)) return "holiday";
  if (key > today) return "upcoming";
  return "school";
};
