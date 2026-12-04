import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  BS_MONTH_NAMES,
  bsMonthLength,
  bsMonthRange,
  dayKeyToBs,
  isSupportedBsYear,
  isSupportedDay,
} from "./bs";
import { type DayKey, type DayRange, dayOfWeek, eachDay, makeDayKey, todayKey } from "./day-key";

export const CALENDAR_SYSTEMS = ["AD", "BS"] as const;
export type CalendarSystem = (typeof CALENDAR_SYSTEMS)[number];
export const DEFAULT_CALENDAR_SYSTEM: CalendarSystem = "AD";

export const isCalendarSystem = (value: unknown): value is CalendarSystem =>
  typeof value === "string" && (CALENDAR_SYSTEMS as readonly string[]).includes(value);

/** A month in either calendar. `month` is 1-based in both. */
export interface MonthRef {
  year: number;
  month: number;
}

export const AD_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const WEEKDAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const adMonthLength = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

const parseKey = (key: DayKey) => ({
  year: Number(key.slice(0, 4)),
  month: Number(key.slice(5, 7)),
  day: Number(key.slice(8, 10)),
});

export const monthRange = (system: CalendarSystem, { year, month }: MonthRef): DayRange => {
  if (system === "BS") return bsMonthRange(year, month);
  return { from: makeDayKey(year, month, 1), to: makeDayKey(year, month, adMonthLength(year, month)) };
};

export const monthDays = (system: CalendarSystem, ref: MonthRef): DayKey[] =>
  eachDay(monthRange(system, ref));

export const monthLength = (system: CalendarSystem, { year, month }: MonthRef): number =>
  system === "BS" ? bsMonthLength(year, month) : adMonthLength(year, month);

/** Day-of-month of a day key in the given calendar. */
export const dayOfMonth = (system: CalendarSystem, key: DayKey): number =>
  system === "BS" && isSupportedDay(key) ? dayKeyToBs(key).day : parseKey(key).day;

export const monthOf = (system: CalendarSystem, key: DayKey): MonthRef => {
  if (system === "BS") {
    const { year, month } = dayKeyToBs(key);
    return { year, month };
  }
  const { year, month } = parseKey(key);
  return { year, month };
};

export const currentMonth = (system: CalendarSystem, now: Date = new Date()): MonthRef =>
  monthOf(system, todayKey(now));

export const shiftMonth = ({ year, month }: MonthRef, delta: number): MonthRef => {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

export const compareMonth = (a: MonthRef, b: MonthRef): number => a.year * 12 + a.month - (b.year * 12 + b.month);

export const isSameMonth = (a: MonthRef, b: MonthRef): boolean => compareMonth(a, b) === 0;

/** Whether the month can be resolved to days (BS months are limited to the calendar table). */
export const isSupportedMonth = (system: CalendarSystem, { year, month }: MonthRef): boolean =>
  month >= 1 && month <= 12 && (system === "AD" || isSupportedBsYear(year));

export const monthName = (system: CalendarSystem, month: number): string =>
  (system === "BS" ? BS_MONTH_NAMES : AD_MONTH_NAMES)[month - 1] ?? "";

/** "Mangsir 2083" / "November 2026". */
export const formatMonth = (system: CalendarSystem, ref: MonthRef): string =>
  `${monthName(system, ref.month)} ${ref.year}`;

export const monthOptions = (system: CalendarSystem) =>
  (system === "BS" ? BS_MONTH_NAMES : AD_MONTH_NAMES).map((label, index) => ({ value: index + 1, label }));

/** `span` years either side of `center`, clipped to what the calendar supports. */
export const yearOptions = (system: CalendarSystem, center: number, span = 2): number[] => {
  const years = Array.from({ length: span * 2 + 1 }, (_, i) => center - span + i);
  return system === "BS" ? years.filter((y) => y >= BS_MIN_YEAR && y <= BS_MAX_YEAR) : years;
};

export interface MonthCell {
  key: DayKey;
  /** Day-of-month in the calendar the grid is drawn in. */
  day: number;
}

/** The month laid out in Sunday-first weeks, padded with `null` to whole weeks. */
export const monthMatrix = (system: CalendarSystem, ref: MonthRef): (MonthCell | null)[] => {
  const days = monthDays(system, ref);
  if (days.length === 0) return [];
  const cells: (MonthCell | null)[] = new Array(dayOfWeek(days[0])).fill(null);
  days.forEach((key, index) => cells.push({ key, day: index + 1 }));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};
