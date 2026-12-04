/**
 * Day-key helpers shared by reports. A day key is the AD `YYYY-MM-DD` of a
 * Nepali calendar day, the same format the web app uses.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Saturday is the only weekly off-day in the Nepali school week (mirrors src/lib/attendance/days.ts). */
const WEEKEND_DAYS: ReadonlySet<number> = new Set([6]);

export const dayKeyToDate = (key: string) => new Date(`${key}T00:00:00.000Z`);

export const dateToDayKey = (date: Date) => date.toISOString().slice(0, 10);

export const addDayKeys = (key: string, days: number) =>
  dateToDayKey(new Date(dayKeyToDate(key).getTime() + days * DAY_MS));

export const daySpan = (from: string, to: string) =>
  Math.round((dayKeyToDate(to).getTime() - dayKeyToDate(from).getTime()) / DAY_MS) + 1;

export const eachDayKey = (from: string, to: string): string[] => {
  const days: string[] = [];
  for (let key = from; key <= to; key = addDayKeys(key, 1)) days.push(key);
  return days;
};

export const isWeekendDay = (key: string) => WEEKEND_DAYS.has(dayKeyToDate(key).getUTCDay());
