/**
 * A day key is the AD `YYYY-MM-DD` of a Nepal calendar day. It is what a `day date` column holds
 * and the only date format that crosses the API boundary.
 *
 * Nepal time is a fixed UTC+05:45 with no daylight saving, so every conversion here is plain
 * arithmetic on UTC milliseconds. Nothing reads the host timezone: results are identical on any
 * server or browser.
 */

export type DayKey = string;

const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Nepal's offset from UTC: +05:45. */
export const NPT_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

/** IANA name, for `Intl` formatting and SQL `AT TIME ZONE`. */
export const NEPAL_TIME_ZONE = "Asia/Kathmandu";

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** Midnight UTC of the calendar date written in the key (not the Nepal instant). */
export const dayKeyToUtcMs = (key: DayKey): number => {
  const match = DAY_KEY_PATTERN.exec(key);
  if (!match) throw new RangeError(`Invalid day key: ${key}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

export const utcMsToDayKey = (ms: number): DayKey => {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

/** True for a well-formed `YYYY-MM-DD` naming a real calendar date (`2026-02-30` is not). */
export const isDayKey = (value: unknown): value is DayKey => {
  if (typeof value !== "string" || !DAY_KEY_PATTERN.test(value)) return false;
  return utcMsToDayKey(dayKeyToUtcMs(value)) === value;
};

export const addDays = (key: DayKey, days: number): DayKey => utcMsToDayKey(dayKeyToUtcMs(key) + days * DAY_MS);

/** Whole days from `a` to `b` (positive when `b` is later). */
export const diffDays = (a: DayKey, b: DayKey): number => Math.round((dayKeyToUtcMs(b) - dayKeyToUtcMs(a)) / DAY_MS);

/** 0 = Sunday … 6 = Saturday, as in the Nepali week. */
export const dayOfWeek = (key: DayKey): number => new Date(dayKeyToUtcMs(key)).getUTCDay();

/** The Nepal day an instant falls in. */
export const instantToDayKey = (instant: Date): DayKey => utcMsToDayKey(instant.getTime() + NPT_OFFSET_MS);

/** Today's Nepal day. `now` is injectable for tests. */
export const todayKey = (now: Date = new Date()): DayKey => instantToDayKey(now);

/** The instant the Nepal day begins: 00:00 NPT (= previous day 18:15 UTC). */
export const dayStart = (key: DayKey): Date => new Date(dayKeyToUtcMs(key) - NPT_OFFSET_MS);

/** The last instant of the Nepal day: 23:59:59.999 NPT. */
export const dayEnd = (key: DayKey): Date => new Date(dayStart(addDays(key, 1)).getTime() - 1);

/**
 * 12:00 NPT of the day. A date-only value stored as an instant goes here: noon is 12 hours from
 * either edge, so no rounding or timezone slip can move it to another day.
 */
export const dayNoon = (key: DayKey): Date => new Date(dayKeyToUtcMs(key) - NPT_OFFSET_MS + DAY_MS / 2);

/**
 * The value Prisma reads from and writes to a `@db.Date` column for a day key (UTC midnight).
 * A `day date` column holds the key itself, not the Nepal instant.
 */
export const dayKeyToDateColumn = (key: DayKey): Date => new Date(dayKeyToUtcMs(key));

/** The day key held by a `@db.Date` value read through Prisma. */
export const dateColumnToDayKey = (value: Date): DayKey => utcMsToDayKey(value.getTime());
