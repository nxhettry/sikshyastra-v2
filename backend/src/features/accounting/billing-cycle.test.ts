import { test } from "node:test";
import assert from "node:assert/strict";
import {
  billingPeriodOf,
  billingPeriodsBetween,
  billingStartMonth,
  buildCycleConfig,
  cycleEndOf,
  cycleRangesBetween,
  cycleStartOf,
  defaultSemesters,
  endOfCycles,
  formatMonthRange,
  semesterViolation,
} from "./billing-cycle";
import { buildCycleChargeLines, chargeLinesForPeriod } from "./billing-utils";
import { awardCoversPeriod, type CalcAward } from "./scholarship-calculator";

const session = { sessionStart: "2026-04", sessionEnd: "2027-03" };
const quarterly = buildCycleConfig({ cycle: "QUARTERLY", ...session });
const halfYearly = buildCycleConfig({ cycle: "HALF_YEARLY", ...session });

const heads = [
  { headKey: "tuition", label: "Tuition", defaultAmount: 2000, billingFrequency: "MONTHLY", isOptional: false },
  { headKey: "exam", label: "Exam", defaultAmount: 500, billingFrequency: "QUARTERLY", chargeMonth: 4, isOptional: false },
  { headKey: "sports", label: "Sports", defaultAmount: 1200, billingFrequency: "ANNUAL", chargeMonth: 4, isOptional: false },
  { headKey: "uniform", label: "Uniform", defaultAmount: 100, billingFrequency: "MONTHLY", isOptional: true },
  { headKey: "kit", label: "Kit", defaultAmount: 800, billingFrequency: "ONE_TIME", isOptional: false },
];

test("cycles are counted from the session start", () => {
  assert.equal(cycleStartOf(quarterly, "2026-05"), "2026-04");
  assert.equal(cycleStartOf(quarterly, "2026-07"), "2026-07");
  assert.equal(cycleStartOf(quarterly, "2027-02"), "2027-01");
  assert.equal(cycleEndOf(halfYearly, "2026-12"), "2027-03");
  assert.equal(cycleStartOf(buildCycleConfig({ cycle: "YEARLY", ...session }), "2027-03"), "2026-04");
});

test("a session that is not a multiple of the cycle ends with a short cycle", () => {
  const config = buildCycleConfig({ cycle: "QUARTERLY", sessionStart: "2026-07", sessionEnd: "2027-04" });
  assert.deepEqual(config.ranges[config.ranges.length - 1], { start: "2027-04", end: "2027-04" });
});

test("semesters follow their own ranges and default to two halves", () => {
  assert.deepEqual(defaultSemesters("2026-07", "2027-05"), [
    { start: "2026-07", end: "2026-12" },
    { start: "2027-01", end: "2027-05" },
  ]);
  const semesters = [
    { start: "2026-04", end: "2026-08" },
    { start: "2026-09", end: "2027-03" },
  ];
  const config = buildCycleConfig({ cycle: "SEMESTER", ...session, semesters });
  assert.equal(cycleStartOf(config, "2026-12"), "2026-09");
  assert.equal(endOfCycles(config, "2026-04", 2), "2027-03");
  assert.equal(
    semesterViolation([{ start: "2026-04", end: "2026-08" }, { start: "2026-10", end: "2027-03" }], "2026-04", "2027-03"),
    "Semester 2 must start the month after semester 1 ends",
  );
});

test("a mid-cycle admission is billed only from its admission month", () => {
  const first = billingPeriodOf(quarterly, "2026-05", "2026-05");
  assert.deepEqual(first.months, ["2026-05", "2026-06"]);
  assert.equal(first.period, "2026-04");
  assert.equal(first.coverageEnd, "2026-06");
  assert.equal(first.label, "May–Jun 2026");
});

test("billing stays inside the session", () => {
  const periods = billingPeriodsBetween(quarterly, "2026-05", "2026-08");
  assert.deepEqual(periods.map((p) => p.period), ["2026-04", "2026-07"]);
  assert.deepEqual(periods[1].months, ["2026-07", "2026-08", "2026-09"]);
  assert.deepEqual(billingPeriodsBetween(quarterly, "2026-09", "2026-08"), []);
  assert.deepEqual(
    billingPeriodsBetween(quarterly, "2027-01", "2027-09").map((p) => p.period),
    ["2027-01"],
  );
  assert.deepEqual(billingPeriodsBetween(quarterly, "2026-01", "2026-04")[0].months, ["2026-04", "2026-05", "2026-06"]);
});

test("scholarship cycle options continue past the session end", () => {
  const ranges = cycleRangesBetween(quarterly, "2027-01", "2027-06");
  assert.deepEqual(ranges.map((r) => r.start), ["2027-01", "2027-04"]);
});

test("a late joiner is billed from the session start; early or out-of-session admissions are not moved", () => {
  assert.equal(billingStartMonth(quarterly, "2026-08"), "2026-04");
  assert.equal(billingStartMonth(quarterly, "2026-02"), "2026-02");
  assert.equal(billingStartMonth(quarterly, "2027-06"), "2027-06");
  assert.equal(billingStartMonth(buildCycleConfig({ cycle: "MONTHLY", sessionStart: null, sessionEnd: null }), "2026-08"), "2026-08");
});

test("month ranges across a year boundary name both years", () => {
  assert.equal(formatMonthRange("2026-10", "2027-03"), "Oct 2026–Mar 2027");
  assert.equal(formatMonthRange("2026-04", "2026-04"), "Apr 2026");
});

test("cycle charges multiply monthly heads, bill periodic heads when due and skip one-time heads", () => {
  assert.deepEqual(buildCycleChargeLines(heads, ["2026-04", "2026-05", "2026-06"]), [
    { headKey: "tuition", label: "Tuition", amount: 6000 },
    { headKey: "exam", label: "Exam", amount: 500 },
    { headKey: "sports", label: "Sports", amount: 1200 },
  ]);
  assert.deepEqual(buildCycleChargeLines(heads, ["2026-05", "2026-06"]), [
    { headKey: "tuition", label: "Tuition", amount: 4000 },
  ]);
});

test("a late joiner's first bill covers the whole cycle, periodic heads included", () => {
  const periods = billingPeriodsBetween(quarterly, billingStartMonth(quarterly, "2026-08"), "2026-08");
  assert.deepEqual(periods.map((p) => p.period), ["2026-04", "2026-07"]);
  assert.deepEqual(chargeLinesForPeriod(heads, quarterly, periods[1]), [
    { headKey: "tuition", label: "Tuition", amount: 6000 },
    { headKey: "exam", label: "Exam", amount: 500 },
  ]);
});

test("a head without a charge month is charged in the session's first month", () => {
  const julySession = buildCycleConfig({ cycle: "MONTHLY", sessionStart: "2026-07", sessionEnd: "2027-06" });
  const annual = [{ headKey: "lab", label: "Lab", defaultAmount: 600, billingFrequency: "ANNUAL", isOptional: false }];
  assert.deepEqual(chargeLinesForPeriod(annual, julySession, billingPeriodOf(julySession, "2026-07")), [
    { headKey: "lab", label: "Lab", amount: 600 },
  ]);
  assert.deepEqual(chargeLinesForPeriod(annual, julySession, billingPeriodOf(julySession, "2026-08")), []);
});

test("an award overlapping any month of a cycle covers that cycle", () => {
  const award: CalcAward = {
    id: "a",
    durationType: "FULL_PROGRAM",
    validFrom: new Date("2026-05-15"),
    validUntil: null,
    oneTimePeriod: null,
    appliedAmount: 0,
    scheme: { name: "S", discountType: "PERCENTAGE", discountValue: 50, targetHeads: ["tuition"] },
  };
  assert.equal(awardCoversPeriod(award, "2026-04", "2026-04", "2026-06"), true);
  assert.equal(awardCoversPeriod(award, "2026-04", "2026-04"), false);
});
