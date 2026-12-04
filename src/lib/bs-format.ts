import { dayKeyToBs, isSupportedDay, makeDayKey, todayKey, toDayKey, type BsDate } from "@/lib/calendar";

// Devanagari BS display helpers. Conversion is delegated to @/lib/calendar;
// attendance screens use its Roman, calendar-system-aware formatters instead.

const NP_MONTHS = [
    "बैशाख", "जेठ", "असार", "श्रावण",
    "भाद्र", "असोज", "कार्तिक", "मंसिर",
    "पुष", "माघ", "फागुन", "चैत्र",
] as const;

const NP_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function toNpNum(n: number | string): string {
    return String(n)
        .split("")
        .map((c) => (c >= "0" && c <= "9" ? NP_DIGITS[parseInt(c)] : c))
        .join("");
}

const toBs = (value: string | Date | null | undefined): BsDate | null => {
    const key = toDayKey(value);
    return key && isSupportedDay(key) ? dayKeyToBs(key) : null;
};

/** "२५ फागुन २०८१"  (full BS date in Devanagari) */
export function formatBs(ad: string | Date | null | undefined): string {
    const bs = toBs(ad);
    if (!bs) return "—";
    return `${toNpNum(bs.day)} ${NP_MONTHS[bs.month - 1]} ${toNpNum(bs.year)}`;
}

/** "फागुन २५, २०८१"  (month-first short form) */
export function formatBsShort(ad: string | Date | null | undefined): string {
    const bs = toBs(ad);
    if (!bs) return "—";
    return `${NP_MONTHS[bs.month - 1]} ${toNpNum(bs.day)}, ${toNpNum(bs.year)}`;
}

/**
 * " (२५ फागुन २०८१)" ready to append right after an already-formatted AD
 * date string. Returns "" when the date is missing/invalid so callers never
 * render a dangling empty-parens suffix.
 */
export function bsSuffix(ad: string | Date | null | undefined): string {
    const bs = formatBs(ad);
    return bs === "—" ? "" : ` (${bs})`;
}

/** Today's Nepali date in Devanagari: "२५ फागुन २०८१" */
export function todayBs(): string {
    return formatBs(todayKey());
}

/** Today's Nepali day as AD YYYY-MM-DD */
export function todayAd(): string {
    return todayKey();
}

/** "२०८१/८२" style academic year label from a BS year number */
export function bsAcademicYearLabel(bsYear: number): string {
    const shortNext = String((bsYear + 1) % 100).padStart(2, "0");
    return `${toNpNum(bsYear)}/${shortNext}`;
}

/** BS month name in Devanagari from 0-indexed month */
export function bsMonthName(month: number): string {
    return NP_MONTHS[month] ?? "";
}

/** Current BS month name */
export function currentBsMonth(): string {
    return NP_MONTHS[dayKeyToBs(todayKey()).month - 1] ?? "";
}

/** Current BS year */
export function currentBsYear(): number {
    return dayKeyToBs(todayKey()).year;
}

/**
 * Converts an AD billing-month key ("YYYY-MM") into its BS month label,
 * e.g. "2026-09" -> "भाद्र २०८३". Uses the 15th of the AD month as the
 * reference day since AD and BS months don't align — the 15th reliably
 * falls within the BS month that covers most of the AD month.
 */
export function formatBsMonthLabel(billingMonth: string): string {
    const [y, m] = billingMonth.split("-").map(Number);
    if (!y || !m) return "—";
    const bs = toBs(makeDayKey(y, m, 15));
    return bs ? `${NP_MONTHS[bs.month - 1]} ${toNpNum(bs.year)}` : "—";
}
