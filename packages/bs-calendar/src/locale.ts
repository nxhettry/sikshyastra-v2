import { type BsDate, type BsMonth, bsMonthName } from "./bs";

export type CalendarLocale = "en" | "ne";

export interface BsFormatOptions {
  locale?: CalendarLocale;
  /** Nepali (०-९) digits. Defaults to true for `ne`, false for `en`. */
  nepaliDigits?: boolean;
}

export const BS_MONTH_NAMES_NE = [
  "बैशाख",
  "जेठ",
  "असार",
  "साउन",
  "भदौ",
  "असोज",
  "कात्तिक",
  "मंसिर",
  "पुस",
  "माघ",
  "फागुन",
  "चैत",
] as const;

/** Sunday-first, matching `WEEKDAY_SHORT`. */
export const WEEKDAY_SHORT_NE = ["आइत", "सोम", "मङ्गल", "बुध", "बिहि", "शुक्र", "शनि"] as const;

const NEPALI_DIGITS = "०१२३४५६७८९";

/** Replaces 0-9 with ०-९; every other character is kept. */
export const toNepaliDigits = (value: string | number): string =>
  String(value).replace(/[0-9]/g, (d) => NEPALI_DIGITS.charAt(Number(d)));

/** Replaces ०-९ with 0-9, for parsing input typed in Nepali. */
export const fromNepaliDigits = (value: string): string =>
  value.replace(/[०-९]/g, (d) => String(NEPALI_DIGITS.indexOf(d)));

export const bsMonthNameIn = (month: number, locale: CalendarLocale = "en"): string => {
  const name = bsMonthName(month);
  return locale === "ne" ? (BS_MONTH_NAMES_NE[month - 1] as string) : name;
};

const digitsFor = (value: string, locale: CalendarLocale, nepaliDigits?: boolean): string =>
  (nepaliDigits ?? locale === "ne") ? toNepaliDigits(value) : value;

/** `3 Poush 2083` / `३ पुस २०८३`. */
export const formatBsIn = (date: BsDate, { locale = "en", nepaliDigits }: BsFormatOptions = {}): string =>
  digitsFor(`${date.day} ${bsMonthNameIn(date.month, locale)} ${date.year}`, locale, nepaliDigits);

/** `Poush 2083` / `पुस २०८३`. */
export const formatBsMonthIn = (month: BsMonth, { locale = "en", nepaliDigits }: BsFormatOptions = {}): string =>
  digitsFor(`${bsMonthNameIn(month.month, locale)} ${month.year}`, locale, nepaliDigits);
