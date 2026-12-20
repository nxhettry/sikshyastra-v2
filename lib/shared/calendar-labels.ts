import {
  type BsMonth,
  type CalendarLocale,
  type DayKey,
  WEEKDAY_SHORT,
  WEEKDAY_SHORT_NE,
  bsMonthRange,
  formatBsMonthIn,
  toNepaliDigits,
} from "@sikshyastra/bs-calendar";

const AD_MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

const adMonth = (key: DayKey): string => AD_MONTH.format(new Date(`${key}T00:00:00Z`));

/** "Dec 2026 – Jan 2027": the AD months a BS month spans. */
export const adSpanOfBsMonth = ({ year, month }: BsMonth): string => {
  const { from, to } = bsMonthRange(year, month);
  const [start, end] = [adMonth(from), adMonth(to)];
  return start === end ? start : `${start} – ${end}`;
};

export const weekdayLabels = (locale: CalendarLocale): readonly string[] => (locale === "ne" ? WEEKDAY_SHORT_NE : WEEKDAY_SHORT);

export const bsMonthTitle = (month: BsMonth, locale: CalendarLocale, nepaliDigits: boolean): string =>
  formatBsMonthIn(month, { locale, nepaliDigits });

export const digits = (value: number, nepali: boolean): string => (nepali ? toNepaliDigits(value) : String(value));
