import { BS_MONTH_NAMES, dayKeyToBs, isSupportedDay } from "./bs";
import { type DayKey, type DayRange, dayOfWeek, toDayKey } from "./day-key";
import { type CalendarSystem, WEEKDAY_SHORT_NAMES } from "./month";

const AD_MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** "Nov 23, 2026". */
export const formatAdDay = (key: DayKey): string =>
  `${AD_MONTH_SHORT[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(8, 10))}, ${key.slice(0, 4)}`;

/** "7 Mangsir 2083", falling back to AD for a day outside the BS table. */
export const formatBsDay = (key: DayKey): string => {
  if (!isSupportedDay(key)) return formatAdDay(key);
  const { year, month, day } = dayKeyToBs(key);
  return `${day} ${BS_MONTH_NAMES[month - 1]} ${year}`;
};

/** "2083-08-07": the numeric BS form used in compact cells and exports. */
export const formatBsNumeric = (key: DayKey): string => {
  if (!isSupportedDay(key)) return key;
  const { year, month, day } = dayKeyToBs(key);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export const formatDay = (system: CalendarSystem, key: DayKey): string =>
  system === "BS" ? formatBsDay(key) : formatAdDay(key);

export interface DayLabel {
  /** The date in the school's calendar. */
  primary: string;
  /** The same date in the other calendar, shown as supporting text. */
  secondary: string;
}

export const formatDayLabel = (system: CalendarSystem, key: DayKey): DayLabel => ({
  primary: formatDay(system, key),
  secondary: formatDay(otherSystem(system), key),
});

/** "7 Mangsir 2083 (Nov 23, 2026)": both calendars on one line, for exports and plain text. */
export const formatDayInline = (system: CalendarSystem, key: DayKey): string => {
  const { primary, secondary } = formatDayLabel(system, key);
  return `${primary} (${secondary})`;
};

export const otherSystem = (system: CalendarSystem): CalendarSystem => (system === "BS" ? "AD" : "BS");

/** "Nov 17, 2026 – Dec 15, 2026". */
export const formatRange = (system: CalendarSystem, { from, to }: DayRange): string =>
  from === to ? formatDay(system, from) : `${formatDay(system, from)} – ${formatDay(system, to)}`;

export const weekdayShort = (key: DayKey): string => WEEKDAY_SHORT_NAMES[dayOfWeek(key)];

/** Formats any date-like value (day key, Date or API timestamp); "—" when it can't be read. */
export const formatDate = (system: CalendarSystem, value: string | Date | null | undefined): string => {
  const key = toDayKey(value);
  return key ? formatDay(system, key) : "—";
};

const nepalTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kathmandu",
  hour: "2-digit",
  minute: "2-digit",
});

/** Wall-clock time in Nepal ("09:15 AM") of an instant, whatever the browser's timezone; "—" when unreadable. */
export const formatNepalTime = (value: string | Date | null | undefined): string => {
  if (!value) return "—";
  const instant = value instanceof Date ? value : new Date(value);
  return Number.isNaN(instant.getTime()) ? "—" : nepalTimeFormatter.format(instant);
};
