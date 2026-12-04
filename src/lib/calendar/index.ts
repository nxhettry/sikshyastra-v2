/**
 * Nepal calendar: the single implementation of "which day is it" and of every
 * AD ↔ BS conversion in the web app. Dates travel as AD day keys; the school's
 * calendar system only decides how months are cut and how days are written.
 */
export * from "./day-key";
export * from "./bs";
export * from "./month";
export * from "./format";
