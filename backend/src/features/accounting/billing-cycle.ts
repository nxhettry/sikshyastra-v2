/**
 * Billing-cycle calendar maths. Pure: a course bills once per cycle inside its
 * session (the course's dates in one academic year). Cycles are counted from
 * the session start; a semester course uses its own semester ranges. Every
 * bill bucket is keyed by its cycle's first month ("YYYY-MM").
 */

export const BILLING_CYCLES = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY", "SEMESTER"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

/** Months per cycle; a semester's real length comes from its range. */
export const CYCLE_LENGTH: Record<BillingCycle, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  HALF_YEARLY: 6,
  YEARLY: 12,
  SEMESTER: 6,
};

export interface MonthRange {
  start: string;
  end: string;
}

export interface CycleConfig {
  cycle: BillingCycle;
  /** Month cycles are counted from (the session start). */
  anchor: string;
  /** Session bounds; null when open-ended (no academic year). */
  sessionStart: string | null;
  sessionEnd: string | null;
  /** The session's cycles, in order and contiguous. */
  ranges: MonthRange[];
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const toIndex = (monthKey: string) => {
  const [y, m] = monthKey.split("-").map(Number);
  return y * 12 + (m - 1);
};

const fromIndex = (index: number) =>
  `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;

export const addMonths = (monthKey: string, n: number) => fromIndex(toIndex(monthKey) + n);

export const monthsBetween = (from: string, to: string) => toIndex(to) - toIndex(from);

export const monthOfYear = (monthKey: string) => Number(monthKey.slice(5, 7));

export const monthRange = (start: string, end: string): string[] =>
  Array.from({ length: Math.max(0, monthsBetween(start, end) + 1) }, (_, i) => addMonths(start, i));

/** Fixed-length cycles from `start` to `end`; the last one is cut at `end`. */
const chunkSession = (start: string, end: string, length: number): MonthRange[] => {
  const out: MonthRange[] = [];
  for (let s = start; s <= end; s = addMonths(s, length)) {
    const e = addMonths(s, length - 1);
    out.push({ start: s, end: e < end ? e : end });
  }
  return out;
};

/** Two halves of a session, the first one month longer when uneven. */
export const defaultSemesters = (start: string, end: string): MonthRange[] => {
  const firstLength = Math.ceil((monthsBetween(start, end) + 1) / 2);
  const split = addMonths(start, firstLength - 1);
  return split >= end ? [{ start, end }] : [{ start, end: split }, { start: addMonths(split, 1), end }];
};

/** Why a semester list cannot be used for a session, or null when valid. */
export const semesterViolation = (
  ranges: MonthRange[],
  sessionStart: string,
  sessionEnd: string,
): string | null => {
  if (ranges.length < 2 || ranges.length > 4) return "A session needs 2 to 4 semesters";
  if (ranges[0].start !== sessionStart) return "The first semester must start when the session starts";
  if (ranges[ranges.length - 1].end !== sessionEnd) return "The last semester must end when the session ends";
  for (let i = 0; i < ranges.length; i += 1) {
    if (ranges[i].end < ranges[i].start) return `Semester ${i + 1} ends before it starts`;
    if (i > 0 && ranges[i].start !== addMonths(ranges[i - 1].end, 1)) {
      return `Semester ${i + 1} must start the month after semester ${i} ends`;
    }
  }
  return null;
};

export const buildCycleConfig = (params: {
  cycle: BillingCycle;
  sessionStart: string | null;
  sessionEnd: string | null;
  semesters?: MonthRange[] | null;
}): CycleConfig => {
  const { cycle, sessionStart, sessionEnd } = params;
  if (!sessionStart || !sessionEnd) {
    return { cycle, anchor: sessionStart ?? "2000-01", sessionStart: null, sessionEnd: null, ranges: [] };
  }
  const ranges =
    cycle === "SEMESTER"
      ? params.semesters && !semesterViolation(params.semesters, sessionStart, sessionEnd)
        ? params.semesters
        : defaultSemesters(sessionStart, sessionEnd)
      : chunkSession(sessionStart, sessionEnd, CYCLE_LENGTH[cycle]);
  return { cycle, anchor: sessionStart, sessionStart, sessionEnd, ranges };
};

export const MONTHLY_CONFIG: CycleConfig = buildCycleConfig({
  cycle: "MONTHLY",
  sessionStart: null,
  sessionEnd: null,
});

/**
 * The cycle holding `monthKey`: one of the session's ranges, or outside the
 * session a fixed-length cycle counted from the session start.
 */
export const cycleRangeOf = (config: CycleConfig, monthKey: string): MonthRange => {
  const inSession = config.ranges.find((r) => r.start <= monthKey && monthKey <= r.end);
  if (inSession) return inSession;
  const length = CYCLE_LENGTH[config.cycle];
  const offset = Math.floor(monthsBetween(config.anchor, monthKey) / length) * length;
  const start = addMonths(config.anchor, offset);
  return { start, end: addMonths(start, length - 1) };
};

export const cycleStartOf = (config: CycleConfig, monthKey: string) => cycleRangeOf(config, monthKey).start;

export const cycleEndOf = (config: CycleConfig, monthKey: string) => cycleRangeOf(config, monthKey).end;

/** First month of the cycle after the one holding `monthKey`. */
export const nextCycleStart = (config: CycleConfig, monthKey: string) =>
  addMonths(cycleEndOf(config, monthKey), 1);

/** Cycles from the one holding `fromKey` up to the one holding `untilKey`, not clipped to the session. */
export const cycleRangesBetween = (config: CycleConfig, fromKey: string, untilKey: string): MonthRange[] => {
  const out: MonthRange[] = [];
  for (let start = cycleStartOf(config, fromKey); start <= untilKey; start = nextCycleStart(config, start)) {
    out.push(cycleRangeOf(config, start));
  }
  return out;
};

/** Last month of `count` cycles starting with the one holding `startKey`. */
export const endOfCycles = (config: CycleConfig, startKey: string, count: number): string => {
  let start = cycleStartOf(config, startKey);
  for (let i = 1; i < count; i += 1) start = nextCycleStart(config, start);
  return cycleEndOf(config, start);
};

const monthName = (monthKey: string) => SHORT_MONTHS[monthOfYear(monthKey) - 1];

/** "Apr 2026", "Apr–Jun 2026" or "Oct 2026–Mar 2027". */
export const formatMonthRange = (fromKey: string, toKey: string): string => {
  if (fromKey === toKey) return `${monthName(fromKey)} ${fromKey.slice(0, 4)}`;
  const sameYear = fromKey.slice(0, 4) === toKey.slice(0, 4);
  return sameYear
    ? `${monthName(fromKey)}–${monthName(toKey)} ${toKey.slice(0, 4)}`
    : `${monthName(fromKey)} ${fromKey.slice(0, 4)}–${monthName(toKey)} ${toKey.slice(0, 4)}`;
};

export const cycleLabel = (config: CycleConfig, monthKey: string) => {
  const range = cycleRangeOf(config, monthKey);
  return formatMonthRange(range.start, range.end);
};

export interface BillingPeriod {
  /** Bucket key: the cycle's first month. */
  period: string;
  /** Months actually billed (from the student's billing start, within the session). */
  months: string[];
  /** Last month of the cycle. */
  coverageEnd: string;
  label: string;
}

/** The cycle containing `monthKey`, billed only from `fromMonth` on. */
export const billingPeriodOf = (
  config: CycleConfig,
  monthKey: string,
  fromMonth?: string,
): BillingPeriod => {
  const { start, end } = cycleRangeOf(config, monthKey);
  const months = monthRange(start, end).filter((m) => !fromMonth || m >= fromMonth);
  return {
    period: start,
    months,
    coverageEnd: end,
    label: formatMonthRange(months[0] ?? start, end),
  };
};

/**
 * Every cycle from the one holding `fromMonth` through the one holding
 * `toMonth`, clipped to the session; none when `fromMonth` is later.
 */
export const billingPeriodsBetween = (
  config: CycleConfig,
  fromMonth: string,
  toMonth: string,
): BillingPeriod[] => {
  const from = config.sessionStart && fromMonth < config.sessionStart ? config.sessionStart : fromMonth;
  const to = config.sessionEnd && toMonth > config.sessionEnd ? config.sessionEnd : toMonth;
  const out: BillingPeriod[] = [];
  if (from > to) return out;
  const last = cycleStartOf(config, to);
  for (let start = cycleStartOf(config, from); start <= last; start = nextCycleStart(config, start)) {
    out.push(billingPeriodOf(config, start, from));
  }
  return out;
};

/**
 * First month a student is billed for. Late joiners pay the whole session, so
 * an admission inside the session bills from its start; one before it bills
 * from the admission month (the session start clips it).
 */
export const billingStartMonth = (config: CycleConfig, admissionMonth: string): string =>
  config.sessionStart && config.sessionEnd && admissionMonth > config.sessionStart && admissionMonth <= config.sessionEnd
    ? config.sessionStart
    : admissionMonth;

/** Last month a schedule is planned to: the session end, or a year from `fromMonth` when open-ended. */
export const scheduleEndMonth = (config: CycleConfig, fromMonth: string) =>
  config.sessionEnd ?? addMonths(fromMonth, 11);

export const cycleNoun = (cycle: BillingCycle) =>
  ({
    MONTHLY: "month",
    QUARTERLY: "quarter",
    HALF_YEARLY: "half-year",
    YEARLY: "year",
    SEMESTER: "semester",
  })[cycle];
