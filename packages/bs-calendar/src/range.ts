import { addDays, type DayKey, dayKeyToUtcMs, dayStart, diffDays, instantToDayKey, isDayKey } from "./day-key";

/** A run of Nepal days, inclusive at both ends: `from` 00:00 → `to` 24:00 NPT. */
export interface DayRange {
  from: DayKey;
  to: DayKey;
}

/** Half-open instant window `[gte, lt)`, ready for a Prisma timestamp filter. */
export interface InstantWindow {
  gte: Date;
  lt: Date;
}

export const isOrderedRange = ({ from, to }: DayRange): boolean => from <= to;

export const assertOrderedRange = (range: DayRange): void => {
  if (!isOrderedRange(range)) throw new RangeError(`Range starts after it ends: ${range.from} > ${range.to}`);
};

/** True for a range of two valid day keys with `from <= to`. */
export const isDayRange = (value: unknown): value is DayRange => {
  if (!value || typeof value !== "object") return false;
  const { from, to } = value as Record<string, unknown>;
  return isDayKey(from) && isDayKey(to) && from <= to;
};

/** The instants covered by a range of Nepal days, for **timestamptz** columns (`at`, `billed_at` …). */
export const rangeWindow = (range: DayRange): InstantWindow => {
  assertOrderedRange(range);
  return { gte: dayStart(range.from), lt: dayStart(addDays(range.to, 1)) };
};

export const dayWindow = (key: DayKey): InstantWindow => rangeWindow({ from: key, to: key });

/**
 * The same range for **`@db.Date`** columns (`day`, `due_on` …), which hold the day key itself.
 * Prisma drops the time from a DATE filter, so these are bounded at UTC midnight: an NPT-midnight
 * bound would shift by a day.
 */
export const dateColumnWindow = (range: DayRange): InstantWindow => {
  assertOrderedRange(range);
  return {
    gte: new Date(dayKeyToUtcMs(range.from)),
    lt: new Date(dayKeyToUtcMs(addDays(range.to, 1))),
  };
};

export const isDayInRange = (key: DayKey, range: DayRange): boolean => key >= range.from && key <= range.to;

export const isInstantInRange = (instant: Date, range: DayRange): boolean =>
  isDayInRange(instantToDayKey(instant), range);

/** Number of days in the range, both ends counted. */
export const rangeLength = (range: DayRange): number => {
  assertOrderedRange(range);
  return diffDays(range.from, range.to) + 1;
};

/** Every day key in the range, oldest first. */
export const eachDay = (range: DayRange): DayKey[] =>
  Array.from({ length: rangeLength(range) }, (_, i) => addDays(range.from, i));

/** A range with its ends swapped if they came in reversed. */
export const orderedRange = (a: DayKey, b: DayKey): DayRange => (a <= b ? { from: a, to: b } : { from: b, to: a });
