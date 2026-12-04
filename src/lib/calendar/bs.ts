import { BS_CALENDAR } from "./bs-calendar.data";
import { addDays, type DayKey, type DayRange, dayKeyToUtcMs, diffDays } from "./day-key";

/** A Bikram Sambat date. `month` is 1-based (1 = Baisakh … 12 = Chaitra). */
export interface BsDate {
  year: number;
  month: number;
  day: number;
}

export const BS_MONTH_NAMES = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

export const BS_MIN_YEAR = BS_CALENDAR[0][0];
export const BS_MAX_YEAR = BS_CALENDAR[BS_CALENDAR.length - 1][0];

export const BS_MIN_DAY: DayKey = BS_CALENDAR[0][1];
export const BS_MAX_DAY: DayKey = addDays(
  BS_CALENDAR[BS_CALENDAR.length - 1][1],
  BS_CALENDAR[BS_CALENDAR.length - 1][2].reduce((sum, len) => sum + len, 0) - 1,
);

const rowFor = (year: number) => {
  const row = BS_CALENDAR[year - BS_MIN_YEAR];
  if (!row || row[0] !== year) {
    throw new RangeError(`BS year ${year} is outside the supported ${BS_MIN_YEAR}–${BS_MAX_YEAR}`);
  }
  return row;
};

export const isSupportedBsYear = (year: number): boolean =>
  Number.isInteger(year) && year >= BS_MIN_YEAR && year <= BS_MAX_YEAR;

export const isSupportedDay = (key: DayKey): boolean => key >= BS_MIN_DAY && key <= BS_MAX_DAY;

export const bsMonthLength = (year: number, month: number): number => {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid BS month: ${month}`);
  }
  return rowFor(year)[2][month - 1];
};

export const isValidBsDate = ({ year, month, day }: BsDate): boolean => {
  if (!isSupportedBsYear(year) || !Number.isInteger(month) || month < 1 || month > 12) return false;
  return Number.isInteger(day) && day >= 1 && day <= bsMonthLength(year, month);
};

export const bsToDayKey = (date: BsDate): DayKey => {
  if (!isValidBsDate(date)) {
    throw new RangeError(`Invalid BS date: ${date.year}-${date.month}-${date.day}`);
  }
  const [, start, months] = rowFor(date.year);
  const offset = months.slice(0, date.month - 1).reduce((sum, len) => sum + len, 0) + date.day - 1;
  return addDays(start, offset);
};

export const dayKeyToBs = (key: DayKey): BsDate => {
  if (!isSupportedDay(key)) {
    throw new RangeError(`${key} is outside BS ${BS_MIN_YEAR}–${BS_MAX_YEAR}`);
  }
  const ms = dayKeyToUtcMs(key);
  let lo = 0;
  let hi = BS_CALENDAR.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (dayKeyToUtcMs(BS_CALENDAR[mid][1]) <= ms) lo = mid;
    else hi = mid - 1;
  }

  const [year, start, months] = BS_CALENDAR[lo];
  let remaining = diffDays(start, key);
  for (let m = 0; m < 12; m++) {
    if (remaining < months[m]) return { year, month: m + 1, day: remaining + 1 };
    remaining -= months[m];
  }
  throw new RangeError(`${key} is outside BS ${BS_MIN_YEAR}–${BS_MAX_YEAR}`);
};

export const bsMonthRange = (year: number, month: number): DayRange => ({
  from: bsToDayKey({ year, month, day: 1 }),
  to: bsToDayKey({ year, month, day: bsMonthLength(year, month) }),
});
