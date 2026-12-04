import {
  BS_MONTH_NAMES,
  type CalendarSystem,
  bsMonthLength,
  bsToDayKey,
  dayKeyToBs,
  isSupportedBsYear,
  isSupportedDay,
  isValidBsDate,
  makeDayKey,
  monthMatrix,
  todayKey,
  toDayKey,
} from "@/lib/calendar";

// Date-input helpers with 0-indexed months, kept for the pickers and forms
// built on them. All conversion is delegated to @/lib/calendar.

export type CalendarMode = CalendarSystem;

export interface BsDateParts {
  year: number;
  month: number; // 0-indexed
  date: number;
}

const AD_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const BS_MONTHS_EN = BS_MONTH_NAMES;

const pad2 = (value: number) => String(value).padStart(2, "0");

export const toAdInputValue = (value: Date) => makeDayKey(value.getFullYear(), value.getMonth() + 1, value.getDate());

export const parseAdInputValue = (value?: string | null): Date | null => {
  if (!value) return null;

  const match = value.match(AD_DATE_PATTERN);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null;
  }

  return parsed;
};

export const parseAdDateValue = (value?: string | Date | null): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const parsedInput = parseAdInputValue(value);
  if (parsedInput) return parsedInput;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};

export const toBsFromAd = (value?: string | Date | null): BsDateParts | null => {
  const key = toDayKey(value);
  if (!key || !isSupportedDay(key)) return null;
  const { year, month, day } = dayKeyToBs(key);
  return { year, month: month - 1, date: day };
};

export interface NepaliDateSchemaValue {
  year: number;
  month: number;
  day: number;
  formatted: string;
}

/** Converts an AD date string/Date to the {year, month, day, formatted} shape the backend's nepaliDateSchema expects. */
export const toNepaliDateSchema = (value?: string | Date | null): NepaliDateSchemaValue | null => {
  const parts = toBsFromAd(value);
  if (!parts) return null;
  const month = parts.month + 1;
  return {
    year: parts.year,
    month,
    day: parts.date,
    formatted: `${parts.year}/${pad2(month)}/${pad2(parts.date)}`,
  };
};

export const toAdFromBs = (year: number, month: number, date: number): string | null => {
  const bs = { year, month: month + 1, day: date };
  return isValidBsDate(bs) ? bsToDayKey(bs) : null;
};

/**
 * Year-only BS <-> AD conversion. A bare AD year straddles two BS years, so
 * both directions use an anchor to stay reversible:
 *   adYearToBsYear(bsYearToAdYear(2075)) === 2075
 *   bsYearToAdYear(adYearToBsYear(2018)) === 2018
 * The AD anchor is July 1, inside the BS year covering most of the AD year.
 */
export const adYearToBsYear = (adYear?: number | null): number | null => {
  if (adYear === null || adYear === undefined || !Number.isInteger(adYear)) return null;
  const anchor = makeDayKey(adYear, 7, 1);
  return isSupportedDay(anchor) ? dayKeyToBs(anchor).year : null;
};

export const bsYearToAdYear = (bsYear?: number | null): number | null => {
  if (bsYear === null || bsYear === undefined || !isSupportedBsYear(bsYear)) return null;
  return Number(bsToDayKey({ year: bsYear, month: 1, day: 1 }).slice(0, 4));
};

export const formatBsInputValue = (parts: BsDateParts | null) => {
  if (!parts) return "";
  return `${parts.year}-${pad2(parts.month + 1)}-${pad2(parts.date)}`;
};

export const getBsDaysInMonth = (year: number, month: number) =>
  isSupportedBsYear(year) && month >= 0 && month <= 11 ? bsMonthLength(year, month + 1) : 32;

// ─── Calendar grid helpers (CalendarPopover) ────────────────────────────────

export interface CalendarMatrixCell {
  day: number;
  /** AD YYYY-MM-DD this cell resolves to — always the selection value, in either calendar mode. */
  ad: string;
}

/** A 42-cell (6x7) grid for one month, padded with `null` so the week columns always align. */
export type CalendarMatrix = (CalendarMatrixCell | null)[];

const MATRIX_SIZE = 42;

const toPopoverMatrix = (mode: CalendarMode, year: number, month: number): CalendarMatrix => {
  if (mode === "BS" && !isSupportedBsYear(year)) return new Array(MATRIX_SIZE).fill(null);
  const cells: CalendarMatrix = monthMatrix(mode, { year, month: month + 1 }).map((cell) =>
    cell ? { day: cell.day, ad: cell.key } : null,
  );
  while (cells.length < MATRIX_SIZE) cells.push(null);
  return cells;
};

export const buildAdMonthMatrix = (year: number, month: number): CalendarMatrix => toPopoverMatrix("AD", year, month);

export const buildBsMonthMatrix = (year: number, month: number): CalendarMatrix => toPopoverMatrix("BS", year, month);

export const getBsToday = (): BsDateParts => {
  const { year, month, day } = dayKeyToBs(todayKey());
  return { year, month: month - 1, date: day };
};

export const shiftAdMonth = (year: number, month: number, delta: number) => {
  const shifted = new Date(year, month + delta, 1);
  return { year: shifted.getFullYear(), month: shifted.getMonth() };
};

export const shiftBsMonth = (year: number, month: number, delta: number) => {
  const index = year * 12 + month + delta;
  return { year: Math.floor(index / 12), month: index % 12 };
};
