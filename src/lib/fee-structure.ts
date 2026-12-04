import type { BillingCycle, MonthRange } from "@/service/accounting/api";

export const BILLING_CYCLE_OPTIONS: { value: BillingCycle; label: string }[] = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly (3 months)" },
  { value: "HALF_YEARLY", label: "Half-yearly (6 months)" },
  { value: "SEMESTER", label: "Semester-wise" },
  { value: "YEARLY", label: "Annual" },
];

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "YYYY-MM" of a "YYYY-MM-DD" date string. */
export const monthKeyOf = (date: string) => date.slice(0, 7);

/**
 * Last month of a session ending on a "YYYY-MM-DD" date: the month before the
 * one its next day falls in, matching the server, so a year ending 16 Jul
 * leaves July to the next year.
 */
export const sessionEndMonthOf = (endDate: string) => {
  const [y, m, d] = endDate.slice(0, 10).split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return monthKeyOf(new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() - 1, 1)).toISOString());
};

const toIndex = (monthKey: string) => {
  const [y, m] = monthKey.split("-").map(Number);
  return y * 12 + (m - 1);
};

export const addMonths = (monthKey: string, n: number) => {
  const index = toIndex(monthKey) + n;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
};

export const monthsInRange = (start: string, end: string): string[] => {
  const count = toIndex(end) - toIndex(start) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => addMonths(start, i));
};

export const formatMonth = (monthKey: string) =>
  `${SHORT_MONTHS[Number(monthKey.slice(5, 7)) - 1]} ${monthKey.slice(0, 4)}`;

export const formatMonthRange = (range: MonthRange) =>
  range.start === range.end ? formatMonth(range.start) : `${formatMonth(range.start)} – ${formatMonth(range.end)}`;

/**
 * Semesters from the first month of each one: each ends the month before the
 * next starts and the last ends with the session.
 */
export const semestersFromStarts = (starts: string[], sessionEnd: string): MonthRange[] =>
  starts.map((start, i) => ({
    start,
    end: i + 1 < starts.length ? addMonths(starts[i + 1], -1) : sessionEnd,
  }));

/** `count` semesters splitting the session as evenly as possible. */
export const evenSemesters = (sessionStart: string, sessionEnd: string, count: number): MonthRange[] => {
  const months = monthsInRange(sessionStart, sessionEnd);
  const parts = Math.max(1, Math.min(count, months.length));
  const starts = Array.from({ length: parts }, (_, i) => months[Math.floor((i * months.length) / parts)]);
  return semestersFromStarts(starts, sessionEnd);
};

/** Semesters fitted to a session: kept when they still cover it, else split evenly. */
export const fitSemesters = (semesters: MonthRange[], sessionStart: string, sessionEnd: string): MonthRange[] => {
  const fits =
    semesters.length >= 2 &&
    semesters[0].start === sessionStart &&
    semesters[semesters.length - 1].end === sessionEnd &&
    semesters.every((s, i) => s.start <= s.end && (i === 0 || s.start === addMonths(semesters[i - 1].end, 1)));
  return fits ? semesters : evenSemesters(sessionStart, sessionEnd, Math.max(2, semesters.length));
};

export interface SessionDraft {
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  semesters: MonthRange[];
}

/** A session's validation message, or null when it can be saved. */
export const sessionDraftError = (draft: SessionDraft): string | null => {
  if (!draft.startDate || !draft.endDate) return "Pick the session start and end dates.";
  if (draft.endDate < draft.startDate) return "The session must end after it starts.";
  if (monthsInRange(monthKeyOf(draft.startDate), sessionEndMonthOf(draft.endDate)).length > 24)
    return "A session can be at most 24 months.";
  return null;
};

export const sessionInputOf = (draft: SessionDraft) => ({
  cycle: draft.cycle,
  startDate: draft.startDate,
  endDate: draft.endDate,
  ...(draft.cycle === "SEMESTER" && { semesters: draft.semesters }),
});

/** Applies a change, refitting semesters to the session when needed. */
export const patchSessionDraft = (draft: SessionDraft, patch: Partial<SessionDraft>): SessionDraft => {
  const next = { ...draft, ...patch };
  if (next.cycle !== "SEMESTER" || sessionDraftError(next)) return next;
  return {
    ...next,
    semesters: fitSemesters(next.semesters, monthKeyOf(next.startDate), sessionEndMonthOf(next.endDate)),
  };
};
