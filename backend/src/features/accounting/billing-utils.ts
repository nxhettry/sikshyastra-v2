/**
 * Charge-line maths shared by the billing run, the installment schedule and
 * pro-forma invoices, so all three always produce the same bill.
 */

import { monthOfYear, type BillingPeriod, type CycleConfig } from "./billing-cycle";

export type FeeRuleHead = {
  headKey: string;
  label: string;
  defaultAmount: number;
  billingFrequency?: string;
  chargeMonth?: number;
  isOptional: boolean;
};

export type ChargeLine = {
  headKey: string;
  label: string;
  amount: number;
};

const ADMISSION_HEAD_KEY = "admission";
const FALLBACK_CHARGE_MONTH = 4;

/** Months between two charges of a periodic head. */
const OCCURRENCE_LENGTH: Record<string, number> = { ANNUAL: 12, SEMI_ANNUAL: 6, QUARTERLY: 3 };

const roundCurrency = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Returns true when a head is charged in the given calendar month.
 *
 * MONTHLY      → always true
 * ONE_TIME     → always false (charged at admission, never in recurring billing)
 * ANNUAL       → true only in chargeMonth
 * SEMI_ANNUAL  → true in chargeMonth and chargeMonth+6
 * QUARTERLY    → true every 3 months starting from chargeMonth
 *
 * A head without chargeMonth uses `defaultChargeMonth` (the session's first month).
 */
export const shouldChargeInMonth = (
  head: FeeRuleHead,
  calendarMonth: number,
  defaultChargeMonth: number = FALLBACK_CHARGE_MONTH,
): boolean => {
  const freq = head.billingFrequency ?? "MONTHLY";
  if (freq === "MONTHLY") return true;
  if (freq === "ONE_TIME") return false;
  const length = OCCURRENCE_LENGTH[freq];
  if (!length) return true;
  const cm = head.chargeMonth ?? defaultChargeMonth;
  return (((calendarMonth - cm) % length) + length) % length === 0;
};

/** Heads that recur: non-optional, not the admission head, positive amount. */
const recurringHeads = (heads: unknown): FeeRuleHead[] =>
  Array.isArray(heads)
    ? heads.filter(
        (raw: any): raw is FeeRuleHead =>
          Boolean(raw) &&
          typeof raw.headKey === "string" &&
          typeof raw.label === "string" &&
          !raw.isOptional &&
          raw.headKey !== ADMISSION_HEAD_KEY &&
          typeof raw.defaultAmount === "number" &&
          Number.isFinite(raw.defaultAmount) &&
          raw.defaultAmount > 0,
      )
    : [];

/**
 * Charge lines for one billing cycle. A head is charged once for every month
 * of the cycle its frequency falls in, so a monthly head on a quarterly cycle
 * bills 3× and a quarterly head bills once.
 */
export const buildCycleChargeLines = (
  heads: unknown,
  months: string[],
  options: { defaultChargeMonth?: number } = {},
): ChargeLine[] => {
  const defaultChargeMonth = options.defaultChargeMonth ?? FALLBACK_CHARGE_MONTH;
  const calendarMonths = months.map(monthOfYear);

  return recurringHeads(heads)
    .map((head): ChargeLine | null => {
      const amount = roundCurrency(head.defaultAmount);
      const times = calendarMonths.filter((m) => shouldChargeInMonth(head, m, defaultChargeMonth)).length;
      const total = roundCurrency(amount * times);
      return total > 0 ? { headKey: head.headKey, label: head.label, amount: total } : null;
    })
    .filter((line): line is ChargeLine => line !== null);
};

/** The bill for one cycle of an admission: the cycle's billed months. */
export const chargeLinesForPeriod = (
  heads: unknown,
  config: CycleConfig,
  billingPeriod: BillingPeriod,
): ChargeLine[] =>
  buildCycleChargeLines(heads, billingPeriod.months, {
    defaultChargeMonth: config.sessionStart ? monthOfYear(config.sessionStart) : undefined,
  });
