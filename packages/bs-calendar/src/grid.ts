import { bsMonthLength, bsToDayKey } from "./bs";
import { addDays, type DayKey, dayOfWeek } from "./day-key";

export interface BsGridDay {
  key: DayKey;
  /** BS day of month, 1-based. */
  bsDay: number;
  /** AD day of month, shown small under the BS day. */
  adDay: number;
}

/** Sunday-first week day names for a BS month grid. */
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * A BS month laid out in Sunday → Saturday weeks for a calendar view. Cells before the 1st and
 * after the last day are `null`, so every week has exactly 7 cells.
 */
export const bsMonthGrid = (year: number, month: number): (BsGridDay | null)[][] => {
  const first = bsToDayKey({ year, month, day: 1 });
  const length = bsMonthLength(year, month);
  const cells: (BsGridDay | null)[] = Array.from({ length: dayOfWeek(first) }, () => null);
  for (let d = 0; d < length; d++) {
    const key = addDays(first, d);
    cells.push({ key, bsDay: d + 1, adDay: Number(key.slice(8, 10)) });
  }
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
};
