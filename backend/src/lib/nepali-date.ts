import NepaliDate from "nepali-date-converter";

/**
 * Year-only BS (Bikram Sambat) <-> AD (Gregorian) conversion, server-side
 * counterpart of the frontend's src/lib/calendar-date.ts helpers.
 *
 * A bare AD year straddles two BS years (BS 2083 begins 2026-04-13), so both
 * directions need an anchor to stay reversible. These two rules round-trip for
 * every year the converter supports:
 *
 *   adYearToBsYear(bsYearToAdYear(2075)) === 2075
 *   bsYearToAdYear(adYearToBsYear(2018)) === 2018
 *
 * Do NOT shortcut this with `adYear + 57` (as some services do): the offset is
 * 56 or 57 depending on the year, so the naive sum drifts outside the modern
 * Nepali calendar's range.
 */

/** Anchor for adYearToBsYear: July 1 sits in the second half of the AD year, so
 *  the resulting BS year is the one covering the majority of it. */
const AD_YEAR_ANCHOR_MONTH = 7;

/** Bounds the converter can service. Also guards partial user input ("20"). */
const MIN_BS_YEAR = 2000;
const MAX_BS_YEAR = 2090;

/** AD year -> BS year, or null when the year isn't convertible. */
export const adYearToBsYear = (adYear?: number | null): number | null => {
  if (adYear === null || adYear === undefined) return null;
  if (!Number.isInteger(adYear)) return null;

  try {
    const year = new NepaliDate(
      new Date(adYear, AD_YEAR_ANCHOR_MONTH - 1, 1),
    ).getYear();
    return year >= MIN_BS_YEAR && year <= MAX_BS_YEAR ? year : null;
  } catch {
    return null;
  }
};

const pad2 = (value: number) => String(value).padStart(2, "0");

/** BS year -> AD year, anchored on Baisakh 1 (the Nepali new year that opens the
 *  BS year). Returns null when the year is out of range or not a real BS year. */
export const bsYearToAdYear = (bsYear?: number | null): number | null => {
  if (bsYear === null || bsYear === undefined) return null;
  if (!Number.isInteger(bsYear)) return null;
  if (bsYear < MIN_BS_YEAR || bsYear > MAX_BS_YEAR) return null;

  try {
    // NepaliDate takes a 0-indexed month, so 0 is Baisakh.
    const nepaliDate = new NepaliDate(bsYear, 0, 1);
    if (
      nepaliDate.getYear() !== bsYear ||
      nepaliDate.getMonth() !== 0 ||
      nepaliDate.getDate() !== 1
    ) {
      return null;
    }

    return nepaliDate.toJsDate().getFullYear();
  } catch {
    return null;
  }
};

/** Matches the `formatted` shape that features/academic-year/academic-year.dto.ts
 *  `nepaliDateSchema` already accepts (YYYY/MM/DD), so a BS date typed into a
 *  spreadsheet cell reads the same way a BS date posted by an academic-year
 *  form does. */
const BS_DATE_STRING_PATTERN = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/;

/**
 * Full BS (Bikram Sambat) date -> AD (Gregorian) "YYYY-MM-DD" string.
 *
 * The counterpart of the frontend's `toAdFromBs` (src/lib/calendar-date.ts), for
 * the paths where a BS date arrives as text rather than through DualDateInput —
 * currently just bulk spreadsheet import.
 *
 * Returns "YYYY-MM-DD" so the result can go straight into `parseDateOnly`, which
 * anchors it at UTC midnight; a full `Date` is deliberately not returned so a
 * caller cannot accidentally persist a server-local instant. Returns null when
 * the text is malformed or names a BS date the converter doesn't have.
 */
export const bsDateToAdDateString = (value: string): string | null => {
  const match = value.trim().match(BS_DATE_STRING_PATTERN);
  if (!match) return null;

  const bsYear = Number(match[1]);
  const bsMonth = Number(match[2]);
  const bsDay = Number(match[3]);

  if (bsYear < MIN_BS_YEAR || bsYear > MAX_BS_YEAR) return null;
  if (bsMonth < 1 || bsMonth > 12) return null;
  if (bsDay < 1 || bsDay > 32) return null;

  try {
    // NepaliDate takes a 0-indexed month, so 0 is Baisakh.
    const nepaliDate = new NepaliDate(bsYear, bsMonth - 1, bsDay);

    // NepaliDate rolls out-of-range days into the next month rather than
    // throwing, so the getters have to be checked to reject e.g. 2083-05-33.
    if (
      nepaliDate.getYear() !== bsYear ||
      nepaliDate.getMonth() !== bsMonth - 1 ||
      nepaliDate.getDate() !== bsDay
    ) {
      return null;
    }

    // Local getters, matching `bsYearToAdYear` above: toJsDate() returns the
    // server-local midnight of that day, so local getters recover the same day
    // regardless of the server's timezone.
    const adDate = nepaliDate.toJsDate();
    const year = adDate.getFullYear();
    if (year < 1000) return null;

    return `${year}-${pad2(adDate.getMonth() + 1)}-${pad2(adDate.getDate())}`;
  } catch {
    return null;
  }
};
