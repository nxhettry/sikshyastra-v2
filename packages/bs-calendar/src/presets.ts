import { bsMonthRange, bsToDayKey, dayKeyToBs, fiscalYearRange, fiscalYearStartOf, previousBsMonth } from "./bs";
import { addDays, dayOfWeek, todayKey } from "./day-key";
import type { DayRange } from "./range";

/**
 * Report presets used by every date-range filter. All are Nepal time and
 * BS-aware. "Custom" is not a preset: it is a plain `from`/`to`.
 */
export const RANGE_PRESETS = [
  "today",
  "yesterday",
  "this_week",
  "last_7_days",
  "this_month",
  "last_month",
  "this_fy",
  "last_fy",
] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number];

export const RANGE_PRESET_LABELS: Record<RangePreset, string> = {
  today: "Today",
  yesterday: "Yesterday",
  this_week: "This week",
  last_7_days: "Last 7 days",
  this_month: "This month",
  last_month: "Last month",
  this_fy: "This FY",
  last_fy: "Last FY",
};

export const isRangePreset = (value: unknown): value is RangePreset =>
  typeof value === "string" && (RANGE_PRESETS as readonly string[]).includes(value);

/** The days a preset covers on `now`'s Nepal day. "This …" presets end today. */
export const resolvePreset = (preset: RangePreset, now: Date = new Date()): DayRange => {
  const today = todayKey(now);

  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const yesterday = addDays(today, -1);
      return { from: yesterday, to: yesterday };
    }
    case "this_week":
      // The Nepali week runs Sunday → Saturday.
      return { from: addDays(today, -dayOfWeek(today)), to: today };
    case "last_7_days":
      return lastDaysRange(7, now);
    case "this_month": {
      const { year, month } = dayKeyToBs(today);
      return { from: bsToDayKey({ year, month, day: 1 }), to: today };
    }
    case "last_month": {
      const { year, month } = dayKeyToBs(today);
      const previous = previousBsMonth(year, month);
      return bsMonthRange(previous.year, previous.month);
    }
    case "this_fy":
      return { from: fiscalYearRange(fiscalYearStartOf(today)).from, to: today };
    case "last_fy":
      return fiscalYearRange(fiscalYearStartOf(today) - 1);
  }
};

/** The preset whose range is exactly `range` on `now`, if any (to highlight it in a picker). */
export const matchPreset = (
  range: DayRange,
  presets: readonly RangePreset[] = RANGE_PRESETS,
  now: Date = new Date(),
): RangePreset | null => {
  for (const p of presets) {
    const r = resolvePreset(p, now);
    if (r.from === range.from && r.to === range.to) return p;
  }
  return null;
};

/** The last `days` Nepal days, today included: `days = 1` is today alone. */
export const lastDaysRange = (days: number, now: Date = new Date()): DayRange => {
  if (!Number.isInteger(days) || days < 1) throw new RangeError(`days must be a positive integer: ${days}`);
  const today = todayKey(now);
  return { from: addDays(today, -(days - 1)), to: today };
};
