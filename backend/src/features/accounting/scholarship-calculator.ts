/**
 * Single source of truth for scholarship discount maths. Pure (no DB access):
 * monthly billing, retroactive apply, admission and pro-forma invoices all
 * call computeScholarshipDiscounts so they can never disagree.
 */

import { schoolMonthKeyOf } from "./school-time";

export type ScholarshipDurationType =
  | "FULL_PROGRAM"
  | "ACADEMIC_YEAR"
  | "TERM"
  | "CUSTOM"
  | "ONE_TIME"
  | "BILLING_CYCLES";

export interface CalcAward {
  id: string;
  durationType: ScholarshipDurationType;
  validFrom: Date;
  validUntil: Date | null;
  /** ONE_TIME only: "admission" | "YYYY-MM"; null = first eligible bill. */
  oneTimePeriod: string | null;
  appliedAmount: number;
  scheme: {
    name: string;
    discountType: "PERCENTAGE" | "FLAT_AMOUNT";
    discountValue: number;
    targetHeads: string[];
  };
}

export interface CalcChargeLine {
  headKey: string;
  label: string;
  amount: number;
}

export interface CalcDiscountLine {
  awardId: string;
  headKey: string;
  label: string;
  amount: number;
}

export interface CalcResult {
  lines: CalcDiscountLine[];
  total: number;
  /** Amount newly consumed per ONE_TIME award (to add to appliedAmount). */
  oneTimeUsage: Map<string, number>;
}

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export const monthKeyOf = schoolMonthKeyOf;

/**
 * Whether an award covers a bill bucket. The bucket spans `coverageMonth`
 * through `coverageEndMonth`: the admission month for the "admission"
 * bucket, otherwise its billing cycle. Any overlap covers the whole bucket.
 */
export const awardCoversPeriod = (
  award: CalcAward,
  period: string,
  coverageMonth: string,
  coverageEndMonth: string = coverageMonth,
): boolean => {
  const fromMonth = monthKeyOf(award.validFrom);

  if (award.durationType === "ONE_TIME") {
    if (award.oneTimePeriod) return award.oneTimePeriod === period;
    return coverageEndMonth >= fromMonth;
  }

  if (coverageEndMonth < fromMonth) return false;
  if (award.validUntil && coverageMonth > monthKeyOf(award.validUntil)) {
    return false;
  }
  return true;
};

export const oneTimeRemaining = (award: CalcAward): number =>
  round2(Math.max(0, award.scheme.discountValue - award.appliedAmount));

/**
 * Most an award may still discount in one bill bucket. A flat amount is a
 * total for the bucket shared across its target heads; a one-time flat is
 * further limited to what is left of it overall.
 */
const bucketBudgetOf = (award: CalcAward, alreadyInBucket: number): number => {
  if (award.scheme.discountType === "PERCENTAGE") return Infinity;
  const flatLeft = round2(Math.max(0, award.scheme.discountValue - alreadyInBucket));
  return award.durationType === "ONE_TIME"
    ? Math.min(flatLeft, oneTimeRemaining(award))
    : flatLeft;
};

export const computeScholarshipDiscounts = (params: {
  chargeLines: CalcChargeLine[];
  awards: CalcAward[];
  period: string;
  coverageMonth: string;
  /** Last month of the bucket's billing cycle; defaults to coverageMonth. */
  coverageEndMonth?: string;
  /** Discount already booked per head in this bucket (any source). */
  existingDiscountByHead?: Map<string, number>;
  /** "awardId:headKey" pairs already posted in this bucket (idempotency). */
  appliedKeys?: Set<string>;
  /** Net discount each award already posted in this bucket. */
  appliedByAward?: Map<string, number>;
}): CalcResult => {
  const { chargeLines, awards, period, coverageMonth, coverageEndMonth } = params;

  const labelOf = new Map(chargeLines.map((l) => [l.headKey, l.label]));
  const baseOf = new Map<string, number>();
  for (const line of chargeLines) {
    baseOf.set(line.headKey, round2((baseOf.get(line.headKey) ?? 0) + line.amount));
  }
  const headCap = new Map<string, number>();
  for (const [headKey, base] of baseOf) {
    const taken = params.existingDiscountByHead?.get(headKey) ?? 0;
    headCap.set(headKey, round2(Math.max(0, base - taken)));
  }

  // Percentages first, then recurring flats, then one-time flats.
  const rank = (a: CalcAward) =>
    a.durationType === "ONE_TIME" ? 2 : a.scheme.discountType === "PERCENTAGE" ? 0 : 1;
  const ordered = awards
    .filter((a) => awardCoversPeriod(a, period, coverageMonth, coverageEndMonth))
    .sort((a, b) => rank(a) - rank(b));

  const lines: CalcDiscountLine[] = [];
  const oneTimeUsage = new Map<string, number>();

  for (const award of ordered) {
    const { scheme } = award;
    const isOneTime = award.durationType === "ONE_TIME";
    let budget = bucketBudgetOf(award, params.appliedByAward?.get(award.id) ?? 0);
    if (budget <= 0) continue;

    const heads = scheme.targetHeads.length > 0 ? scheme.targetHeads : [...baseOf.keys()];
    for (const headKey of heads) {
      if (!headCap.has(headKey)) continue;
      if (params.appliedKeys?.has(`${award.id}:${headKey}`)) continue;

      const cap = headCap.get(headKey) ?? 0;
      if (cap <= 0) continue;

      const base = baseOf.get(headKey) ?? 0;
      const raw =
        scheme.discountType === "PERCENTAGE"
          ? base * (Math.min(scheme.discountValue, 100) / 100)
          : budget;
      const amount = round2(Math.min(raw, cap, budget));
      if (amount <= 0) continue;

      headCap.set(headKey, round2(cap - amount));
      budget = round2(budget - amount);
      if (isOneTime) {
        oneTimeUsage.set(award.id, round2((oneTimeUsage.get(award.id) ?? 0) + amount));
      }
      lines.push({
        awardId: award.id,
        headKey,
        label: `${scheme.name} — ${labelOf.get(headKey) ?? headKey}`,
        amount,
      });
      if (budget <= 0) break;
    }
  }

  return {
    lines,
    total: round2(lines.reduce((s, l) => s + l.amount, 0)),
    oneTimeUsage,
  };
};

export const toCalcAward = (row: any): CalcAward => ({
  id: row.id,
  durationType: row.durationType,
  validFrom: new Date(row.validFrom),
  validUntil: row.validUntil ? new Date(row.validUntil) : null,
  oneTimePeriod: row.oneTimePeriod ?? null,
  appliedAmount: row.appliedAmount ?? 0,
  scheme: {
    name: row.scheme.name,
    discountType: row.scheme.discountType,
    discountValue: row.scheme.discountValue,
    targetHeads: row.scheme.targetHeads,
  },
});

/** Discount lines a bill bucket's charges would attract (invoice previews). */
export const projectDiscountLines = (
  awardRows: any[],
  chargeLines: CalcChargeLine[],
  bucket: { period: string; coverageEnd: string },
) =>
  computeScholarshipDiscounts({
    chargeLines,
    awards: awardRows.map(toCalcAward),
    period: bucket.period,
    coverageMonth: bucket.period,
    coverageEndMonth: bucket.coverageEnd,
  }).lines.map((l) => ({ headKey: l.headKey, label: l.label, amount: l.amount }));
