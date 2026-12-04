/**
 * A day key is the AD `YYYY-MM-DD` of a Nepali calendar day. It is the only
 * date format that crosses the API boundary; BS is a presentation concern.
 *
 * Nepal time is a fixed UTC+05:45 with no daylight saving, so every conversion
 * here is plain arithmetic on UTC milliseconds and never reads the host
 * timezone: results are identical on any browser.
 */

export type DayKey = string;

/** An inclusive run of days, `from` 00:00 → `to` 24:00 Nepal time. */
export interface DayRange {
  from: DayKey;
  to: DayKey;
}

const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export const NPT_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** Midnight UTC of the calendar date written in the key. */
export const dayKeyToUtcMs = (key: DayKey): number => {
  const match = DAY_KEY_PATTERN.exec(key);
  if (!match) throw new RangeError(`Invalid day key: ${key}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

export const utcMsToDayKey = (ms: number): DayKey => {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

/** True for a well-formed `YYYY-MM-DD` naming a real calendar date. */
export const isDayKey = (value: unknown): value is DayKey => {
  if (typeof value !== "string" || !DAY_KEY_PATTERN.test(value)) return false;
  return utcMsToDayKey(dayKeyToUtcMs(value)) === value;
};

export const makeDayKey = (year: number, month: number, day: number): DayKey =>
  `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

export const addDays = (key: DayKey, days: number): DayKey =>
  utcMsToDayKey(dayKeyToUtcMs(key) + days * DAY_MS);

/** Whole days from `a` to `b` (positive when `b` is later). */
export const diffDays = (a: DayKey, b: DayKey): number =>
  Math.round((dayKeyToUtcMs(b) - dayKeyToUtcMs(a)) / DAY_MS);

/** 0 = Sunday … 6 = Saturday. */
export const dayOfWeek = (key: DayKey): number => new Date(dayKeyToUtcMs(key)).getUTCDay();

/** The Nepali day an instant falls in. */
export const instantToDayKey = (instant: Date): DayKey =>
  utcMsToDayKey(instant.getTime() + NPT_OFFSET_MS);

/** Today's Nepali day, whatever timezone the browser is set to. */
export const todayKey = (now: Date = new Date()): DayKey => instantToDayKey(now);

/** Every day key in the range, oldest first. */
export const eachDay = ({ from, to }: DayRange): DayKey[] => {
  const length = diffDays(from, to) + 1;
  return length > 0 ? Array.from({ length }, (_, i) => addDays(from, i)) : [];
};

export const isInRange = (key: DayKey, { from, to }: DayRange): boolean => key >= from && key <= to;

/**
 * Normalises the shapes dates arrive in to a day key:
 * - a day key is kept as is;
 * - a `Date` is read by its local calendar fields (what date pickers produce);
 * - any other string is an instant (e.g. an API timestamp), read in Nepal time.
 */
export const toDayKey = (value: string | Date | null | undefined): DayKey | null => {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return makeDayKey(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }
  if (isDayKey(value)) return value;
  const instant = new Date(value);
  return Number.isNaN(instant.getTime()) ? null : instantToDayKey(instant);
};
