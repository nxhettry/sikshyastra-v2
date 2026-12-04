/**
 * Calendar maths in the school's timezone, independent of the server's TZ.
 * Nepal has no DST, so a fixed offset is exact.
 */
export const SCHOOL_TIME_ZONE = "Asia/Kathmandu";
const SCHOOL_UTC_OFFSET = "+05:45";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SCHOOL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "YYYY-MM-DD" of the instant as seen in the school's timezone. */
export const schoolDayKeyOf = (date: Date): string => dayFormatter.format(new Date(date));

/** "YYYY-MM" of the instant as seen in the school's timezone. */
export const schoolMonthKeyOf = (date: Date): string => schoolDayKeyOf(date).slice(0, 7);

/** Midnight (school timezone) at the start of the given instant's day. */
export const startOfSchoolDay = (date: Date = new Date()): Date =>
  new Date(`${schoolDayKeyOf(date)}T00:00:00${SCHOOL_UTC_OFFSET}`);

/** Midnight (school timezone) on the first day of a "YYYY-MM" month. */
export const startOfSchoolMonth = (monthKey: string): Date =>
  new Date(`${monthKey}-01T00:00:00${SCHOOL_UTC_OFFSET}`);

/** Midnight (school timezone) on the last day of a "YYYY-MM" month. */
export const lastDayOfSchoolMonth = (monthKey: string): Date => {
  const [y, m] = monthKey.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return new Date(`${monthKey}-${String(days).padStart(2, "0")}T00:00:00${SCHOOL_UTC_OFFSET}`);
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Last month a period ending on `endDate` covers: the month before the one its
 * next day falls in. Nepali years end mid-month (e.g. 16 Jul), and the next
 * year starting the following day owns that month, so years never share one.
 */
export const periodEndMonthOf = (endDate: Date | string): string => {
  const next = schoolMonthKeyOf(new Date(new Date(endDate).getTime() + DAY_MS));
  const [y, m] = next.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};
