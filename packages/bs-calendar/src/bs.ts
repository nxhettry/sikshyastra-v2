import { BS_CALENDAR, type BsYearRow } from "./data";
import { addDays, type DayKey, dayKeyToUtcMs, diffDays, instantToDayKey } from "./day-key";
import type { DayRange } from "./range";

/** A Bikram Sambat date. `month` is 1-based (1 = Baisakh … 12 = Chaitra). */
export interface BsDate {
  year: number;
  month: number;
  day: number;
}

/** A BS month. `month` is 1-based. */
export interface BsMonth {
  year: number;
  month: number;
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

export type BsMonthName = (typeof BS_MONTH_NAMES)[number];

/** Nepal's fiscal year starts on 1 Shrawan. */
export const FISCAL_YEAR_START_MONTH = 4;

const rowAt = (index: number): BsYearRow => {
  const row = BS_CALENDAR[index];
  if (!row) throw new RangeError(`No BS calendar row at index ${index}`);
  return row;
};

const monthAt = (months: readonly number[], index: number): number => {
  const length = months[index];
  if (length === undefined) throw new RangeError(`No BS month at index ${index}`);
  return length;
};

const FIRST_ROW = rowAt(0);
const LAST_ROW = rowAt(BS_CALENDAR.length - 1);

export const BS_MIN_YEAR: number = FIRST_ROW[0];
export const BS_MAX_YEAR: number = LAST_ROW[0];

/** First and last day the table covers (1 Baisakh BS_MIN_YEAR … last of Chaitra BS_MAX_YEAR). */
export const BS_FIRST_DAY: DayKey = FIRST_ROW[1];
export const BS_LAST_DAY: DayKey = addDays(
  LAST_ROW[1],
  LAST_ROW[2].reduce((sum, len) => sum + len, 0) - 1,
);

const rowFor = (year: number) => {
  const row = Number.isInteger(year) ? BS_CALENDAR[year - BS_MIN_YEAR] : undefined;
  if (!row || row[0] !== year) {
    throw new RangeError(`BS year ${year} is outside the supported ${BS_MIN_YEAR}–${BS_MAX_YEAR}`);
  }
  return row;
};

const assertMonth = (month: number) => {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError(`Invalid BS month: ${month}`);
};

export const bsMonthName = (month: number): BsMonthName => {
  assertMonth(month);
  return BS_MONTH_NAMES[month - 1] as BsMonthName;
};

export const bsMonthLength = (year: number, month: number): number => {
  assertMonth(month);
  return monthAt(rowFor(year)[2], month - 1);
};

/** True when the BS date exists and is inside the table. Never throws. */
export const isBsDate = (value: BsDate): boolean => {
  const { year, month, day } = value;
  if (!Number.isInteger(year) || year < BS_MIN_YEAR || year > BS_MAX_YEAR) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  return Number.isInteger(day) && day >= 1 && day <= bsMonthLength(year, month);
};

export const bsToDayKey = ({ year, month, day }: BsDate): DayKey => {
  const [, start, months] = rowFor(year);
  if (!Number.isInteger(day) || day < 1 || day > bsMonthLength(year, month)) {
    throw new RangeError(`Invalid BS date: ${year}-${month}-${day}`);
  }
  const offset = months.slice(0, month - 1).reduce((sum, len) => sum + len, 0) + day - 1;
  return addDays(start, offset);
};

export const dayKeyToBs = (key: DayKey): BsDate => {
  const ms = dayKeyToUtcMs(key);
  if (ms < dayKeyToUtcMs(BS_FIRST_DAY)) throw new RangeError(`${key} is before BS ${BS_MIN_YEAR}`);
  if (ms > dayKeyToUtcMs(BS_LAST_DAY)) throw new RangeError(`${key} is after BS ${BS_MAX_YEAR}`);

  // Binary search for the last BS year starting on or before the key.
  let lo = 0;
  let hi = BS_CALENDAR.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (dayKeyToUtcMs(rowAt(mid)[1]) <= ms) lo = mid;
    else hi = mid - 1;
  }

  const [year, start, months] = rowAt(lo);
  let remaining = diffDays(start, key);
  for (let m = 0; m < 12; m++) {
    const length = monthAt(months, m);
    if (remaining < length) return { year, month: m + 1, day: remaining + 1 };
    remaining -= length;
  }
  /* c8 ignore next */
  throw new RangeError(`${key} is after BS ${BS_MAX_YEAR}`);
};

/** The BS date of the Nepal day an instant falls in. */
export const instantToBs = (instant: Date): BsDate => dayKeyToBs(instantToDayKey(instant));

export const bsMonthRange = (year: number, month: number): DayRange => ({
  from: bsToDayKey({ year, month, day: 1 }),
  to: bsToDayKey({ year, month, day: bsMonthLength(year, month) }),
});

/** Previous BS month, rolling Baisakh back to the previous year's Chaitra. */
export const previousBsMonth = (year: number, month: number): BsMonth =>
  month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };

/** Next BS month, rolling Chaitra over to the next year's Baisakh. */
export const nextBsMonth = (year: number, month: number): BsMonth =>
  month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };

/** Compare two BS months: negative when `a` is earlier. */
export const compareBsMonth = (a: BsMonth, b: BsMonth): number => a.year * 12 + a.month - (b.year * 12 + b.month);

// ── Fiscal years (1 Shrawan … last day of Ashadh) ────────────────────────────────────────────

/** Fiscal year name, e.g. `2083/84`. */
export const fiscalYearName = (startYear: number): string =>
  `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;

/** Label shown in the UI: `FY 2083/84`. */
export const fiscalYearLabel = (startYear: number): string => `FY ${fiscalYearName(startYear)}`;

/**
 * The start year of a fiscal year name (`2083/84` → 2083, `FY 2083/84` too). Null when the name is
 * malformed or its two halves are not consecutive years.
 */
export const parseFiscalYearName = (name: string): number | null => {
  const m = /^(?:FY\s*)?(\d{4})\/(\d{2})$/i.exec(name.trim());
  if (!m) return null;
  const start = Number(m[1]);
  return (start + 1) % 100 === Number(m[2]) ? start : null;
};

/** 1 Shrawan of `startYear` … last day of Ashadh of `startYear + 1`. */
export const fiscalYearRange = (startYear: number): DayRange => ({
  from: bsToDayKey({ year: startYear, month: FISCAL_YEAR_START_MONTH, day: 1 }),
  to: addDays(bsToDayKey({ year: startYear + 1, month: FISCAL_YEAR_START_MONTH, day: 1 }), -1),
});

/** BS year in which the fiscal year containing `key` started. */
export const fiscalYearStartOf = (key: DayKey): number => {
  const bs = dayKeyToBs(key);
  return bs.month >= FISCAL_YEAR_START_MONTH ? bs.year : bs.year - 1;
};

/** The fiscal year a BS month belongs to. */
export const fiscalYearOfBsMonth = ({ year, month }: BsMonth): number =>
  month >= FISCAL_YEAR_START_MONTH ? year : year - 1;

/** The 12 BS months of a fiscal year, Shrawan first. */
export const fiscalYearMonths = (startYear: number): BsMonth[] =>
  Array.from({ length: 12 }, (_, i) => {
    const m = FISCAL_YEAR_START_MONTH + i;
    return m <= 12 ? { year: startYear, month: m } : { year: startYear + 1, month: m - 12 };
  });

// ── Formatting ───────────────────────────────────────────────────────────────────────────────

/** `18 Mangsir 2083`. */
export const formatBs = ({ year, month, day }: BsDate): string => `${day} ${bsMonthName(month)} ${year}`;

/** `Mangsir 2083`. */
export const formatBsMonth = ({ year, month }: BsMonth): string => `${bsMonthName(month)} ${year}`;

/** `2083-08-18`: the numeric BS date printed on registers and certificates. */
export const formatBsNumeric = ({ year, month, day }: BsDate): string =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** Parse `2083-08-18` (or `2083/08/18`, `2083.8.18`). Null unless it names a real BS date. */
export const parseBsNumeric = (value: string): BsDate | null => {
  const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(value.trim());
  if (!m) return null;
  const bs = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  return isBsDate(bs) ? bs : null;
};

// ── Academic sessions ────────────────────────────────────────────────────────────────────────

/**
 * Academic sessions share the fiscal-year label (`2083/84`) but not its dates: each school stores
 * its own session start and end. Only the naming is shared.
 */
export const academicSessionName = fiscalYearName;
export const parseAcademicSessionName = parseFiscalYearName;
