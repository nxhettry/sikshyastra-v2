import {
  BS_FIRST_DAY,
  BS_LAST_DAY,
  type DayKey,
  bsToDayKey,
  dayKeyToBs,
  fromNepaliDigits,
  isBsDate,
  isDayKey,
} from "@sikshyastra/bs-calendar";

/** The calendar a typed date is read in. */
export type DateEntryMode = "BS" | "AD";

const NUMERIC_DATE = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/;

const inSupportedRange = (key: DayKey): boolean => key >= BS_FIRST_DAY && key <= BS_LAST_DAY;

/**
 * A typed date (`2083-09-03`, `2083/9/3`, Nepali digits too) read as BS or AD, as a day key.
 * Null when it is not a real date or falls outside the BS table.
 */
export const parseTypedDate = (text: string, mode: DateEntryMode): DayKey | null => {
  const match = NUMERIC_DATE.exec(fromNepaliDigits(text.trim()));
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  let key: DayKey;
  if (mode === "BS") {
    const bs = { year, month, day };
    if (!isBsDate(bs)) return null;
    key = bsToDayKey(bs);
  } else {
    key = `${match[1]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (!isDayKey(key)) return null;
  }
  return inSupportedRange(key) ? key : null;
};

/** The text a field shows for a day key in the given mode: `2083-09-03` or `2026-12-18`. */
export const formatTypedDate = (key: DayKey, mode: DateEntryMode): string => {
  if (mode === "AD") return key;
  const { year, month, day } = dayKeyToBs(key);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const AD_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** "Dec 18, 2026": the muted AD line under a BS date. Day keys are UTC-midnight safe. */
export const formatAd = (key: DayKey): string => AD_FORMAT.format(new Date(`${key}T00:00:00Z`));
