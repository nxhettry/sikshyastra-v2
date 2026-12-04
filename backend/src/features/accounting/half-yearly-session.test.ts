import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  billingPeriodsBetween,
  billingStartMonth,
  buildCycleConfig,
  cycleEndOf,
} from "./billing-cycle";
import { chargeLinesForPeriod } from "./billing-utils";
import { computeScholarshipDiscounts, type CalcAward } from "./scholarship-calculator";
import { lastDayOfSchoolMonth, periodEndMonthOf, schoolMonthKeyOf, startOfSchoolMonth } from "./school-time";

// A Shrawan–Asar academic year: 17 Jul 2026 to 16 Jul 2027 (stored either as
// UTC midnight or as school-midnight).
const yearStart = new Date("2026-07-17T00:00:00Z");
const yearEnd = new Date("2027-07-16T00:00:00Z");
const sessionStart = schoolMonthKeyOf(yearStart);
const sessionEnd = periodEndMonthOf(yearEnd);
const config = buildCycleConfig({ cycle: "HALF_YEARLY", sessionStart, sessionEnd });

const heads = [
  { headKey: "tuition", label: "Tuition", defaultAmount: 10000, billingFrequency: "MONTHLY", isOptional: false },
  { headKey: "exam", label: "Exam", defaultAmount: 3000, billingFrequency: "SEMI_ANNUAL", isOptional: false },
];

const billFor = (admissionMonth: string, untilMonth: string) => {
  const start = billingStartMonth(config, admissionMonth);
  return billingPeriodsBetween(config, start, untilMonth).map((p) => ({
    period: p.period,
    months: p.months.length,
    lines: chargeLinesForPeriod(heads, config, p),
  }));
};

const amountOf = (lines: { headKey: string; amount: number }[], key: string) =>
  lines.find((l) => l.headKey === key)?.amount ?? 0;

describe("Shrawan-start year billed half-yearly", () => {
  it("covers twelve months: the next year owns the month this one ends in", () => {
    assert.equal(sessionStart, "2026-07");
    assert.equal(sessionEnd, "2027-06");
    assert.equal(periodEndMonthOf(new Date("2027-07-15T18:15:00Z")), "2027-06");
    assert.equal(periodEndMonthOf(new Date("2027-04-12T18:15:00Z")), "2027-03");
    assert.equal(periodEndMonthOf(new Date("2026-12-31T18:15:00Z")), "2026-12");
    assert.deepEqual(config.ranges, [
      { start: "2026-07", end: "2026-12" },
      { start: "2027-01", end: "2027-06" },
    ]);
  });

  it("bills exactly two half-years, even for students admitted in earlier years", () => {
    const bills = billFor("2024-07", "2027-07");
    assert.deepEqual(bills.map((b) => b.period), ["2026-07", "2027-01"]);
    for (const bill of bills) {
      assert.equal(amountOf(bill.lines, "tuition"), 60000);
      assert.equal(amountOf(bill.lines, "exam"), 3000);
    }
  });

  it("bills a mid-cycle joiner the whole half-year, the months before joining included", () => {
    const [first, second] = billFor("2026-09", "2027-06");
    assert.equal(first.period, "2026-07");
    assert.equal(first.months, 6);
    assert.equal(amountOf(first.lines, "tuition"), 60000);
    assert.equal(amountOf(first.lines, "exam"), 3000);
    assert.equal(amountOf(second.lines, "tuition"), 60000);
  });

  it("a yearly scholarship discounts both half-year bills and nothing after", () => {
    const award: CalcAward = {
      id: "y1",
      durationType: "ACADEMIC_YEAR",
      validFrom: startOfSchoolMonth(schoolMonthKeyOf(yearStart)),
      validUntil: lastDayOfSchoolMonth(cycleEndOf(config, periodEndMonthOf(yearEnd))),
      oneTimePeriod: null,
      appliedAmount: 0,
      scheme: { name: "Topper", discountType: "PERCENTAGE", discountValue: 50, targetHeads: ["tuition"] },
    };
    const discountFor = (period: string, end: string) =>
      computeScholarshipDiscounts({
        chargeLines: [{ headKey: "tuition", label: "Tuition", amount: 60000 }],
        awards: [award],
        period,
        coverageMonth: period,
        coverageEndMonth: end,
      }).total;
    assert.equal(discountFor("2026-07", "2026-12"), 30000);
    assert.equal(discountFor("2027-01", "2027-06"), 30000);
    assert.equal(discountFor("2027-07", "2027-12"), 0);
  });

  it("a next-year scholarship awarded before promotion covers exactly that year", () => {
    const nextStart = new Date("2027-07-17T00:00:00Z");
    const nextEnd = new Date("2028-07-16T00:00:00Z");
    // Resolved with the student's current-year cycle config, as the award service does.
    assert.equal(cycleEndOf(config, schoolMonthKeyOf(nextStart)), "2027-12");
    assert.equal(cycleEndOf(config, periodEndMonthOf(nextEnd)), "2028-06");
    const next = buildCycleConfig({
      cycle: "HALF_YEARLY",
      sessionStart: schoolMonthKeyOf(nextStart),
      sessionEnd: periodEndMonthOf(nextEnd),
    });
    assert.deepEqual(next.ranges, [
      { start: "2027-07", end: "2027-12" },
      { start: "2028-01", end: "2028-06" },
    ]);
  });
});
