// Attendance days are Nepal calendar days (+05:45, no DST), independent of
// the server's timezone. Date-only values follow the codebase convention of
// UTC midnight of that calendar date (what Prisma returns for @db.Date).

export const NEPAL_OFFSET_MS = 345 * 60_000;

/** Instant at which the given date-only value's day begins in Nepal. */
export const nepalDayStart = (dateOnly: Date): Date => new Date(dateOnly.getTime() - NEPAL_OFFSET_MS);

/** Nepal calendar date (YYYY-MM-DD) that an instant falls on. */
export const toNepalDateString = (instant: Date): string =>
  new Date(instant.getTime() + NEPAL_OFFSET_MS).toISOString().slice(0, 10);

/** Today's Nepal calendar date as a date-only value. */
export const nepalToday = (now: Date = new Date()): Date => new Date(`${toNepalDateString(now)}T00:00:00.000Z`);

/** Nepal wall-clock time of an instant as "YYYY-MM-DD HH:mm:ss", for exports people read. */
export const toNepalDateTimeString = (instant: Date): string =>
  new Date(instant.getTime() + NEPAL_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60_000;

/** Instant bounds for timestamp filters: `gte` inclusive, `lt` exclusive; a missing end is open. */
export interface InstantWindow {
  gte?: Date;
  lt?: Date;
}

const parseDayKey = (value: string): Date | null => {
  if (!DAY_KEY_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
};

/**
 * The instants covered by an inclusive run of Nepal days given as YYYY-MM-DD,
 * from 00:00 NPT on `from` to 24:00 NPT on `to`. Returns null when a value is
 * not a real day or the range is reversed.
 */
export const nepalDaysWindow = (from?: string, to?: string): InstantWindow | null => {
  const fromDate = from ? parseDayKey(from) : undefined;
  const toDate = to ? parseDayKey(to) : undefined;
  if (fromDate === null || toDate === null) return null;
  if (fromDate && toDate && fromDate > toDate) return null;

  return {
    ...(fromDate ? { gte: nepalDayStart(fromDate) } : {}),
    ...(toDate ? { lt: nepalDayStart(new Date(toDate.getTime() + DAY_MS)) } : {}),
  };
};
