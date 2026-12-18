/**
 * @sikshyastra/bs-calendar: the single implementation of "which day is it" for Sikshyastra,
 * in the browser and on the server. Ported from restrofuel-audit's package of the same shape.
 *
 * - Business day = Nepal wall-clock day (UTC+05:45, no DST), held as an AD `YYYY-MM-DD` day key.
 * - BS dates come from one table (`data.ts`) covering BS 2000–2089.
 * - Fiscal year = 1 Shrawan … last day of Ashadh, named `2083/84`. Academic sessions use the same label.
 *
 * Pure functions only; nothing reads the host timezone.
 */
export * from "./day-key";
export * from "./bs";
export * from "./range";
export * from "./presets";
export * from "./grid";
export * from "./clock";
export * from "./locale";
