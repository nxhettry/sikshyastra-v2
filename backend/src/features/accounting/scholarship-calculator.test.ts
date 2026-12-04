import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeScholarshipDiscounts,
  awardCoversPeriod,
  monthKeyOf,
  type CalcAward,
} from "./scholarship-calculator";
import { startOfSchoolDay } from "./school-time";

const award = (over: Omit<Partial<CalcAward>, "scheme"> & { scheme?: Partial<CalcAward["scheme"]> } = {}): CalcAward => ({
  id: "a1",
  durationType: "FULL_PROGRAM",
  validFrom: new Date("2026-04-01"),
  validUntil: null,
  oneTimePeriod: null,
  appliedAmount: 0,
  ...over,
  scheme: {
    name: "Merit",
    discountType: "PERCENTAGE",
    discountValue: 20,
    targetHeads: ["tuition"],
    ...over.scheme,
  },
});

const lines = [
  { headKey: "tuition", label: "Tuition", amount: 1000 },
  { headKey: "exam", label: "Exam", amount: 200 },
];

const calc = (awards: CalcAward[], period = "2026-06", extra = {}) =>
  computeScholarshipDiscounts({ chargeLines: lines, awards, period, coverageMonth: period, ...extra });

describe("school-time", () => {
  it("buckets instants by the school's calendar month, not the server's", () => {
    assert.equal(monthKeyOf(new Date("2026-03-31T18:15:00Z")), "2026-04");
    assert.equal(monthKeyOf(new Date("2026-03-31T18:14:59Z")), "2026-03");
  });

  it("starts the school day at local midnight", () => {
    assert.equal(
      startOfSchoolDay(new Date("2026-06-30T20:00:00Z")).toISOString(),
      "2026-06-30T18:15:00.000Z",
    );
  });
});

describe("awardCoversPeriod", () => {
  it("checks the billing month against the window edges", () => {
    const a = award({ durationType: "ACADEMIC_YEAR", validUntil: new Date("2027-03-31") });
    assert.equal(awardCoversPeriod(a, "2026-03", "2026-03"), false);
    assert.equal(awardCoversPeriod(a, "2026-04", "2026-04"), true);
    assert.equal(awardCoversPeriod(a, "2027-03", "2027-03"), true);
    assert.equal(awardCoversPeriod(a, "2027-04", "2027-04"), false);
  });

  it("open-ended full-program awards have no end", () => {
    assert.equal(awardCoversPeriod(award(), "2030-01", "2030-01"), true);
  });

  it("one-time awards only cover their target period", () => {
    const a = award({ durationType: "ONE_TIME", oneTimePeriod: "2026-06" });
    assert.equal(awardCoversPeriod(a, "2026-05", "2026-05"), false);
    assert.equal(awardCoversPeriod(a, "2026-06", "2026-06"), true);
  });
});

describe("computeScholarshipDiscounts", () => {
  it("applies percentage to targeted heads only", () => {
    const r = calc([award()]);
    assert.equal(r.total, 200);
    assert.equal(r.lines[0].headKey, "tuition");
  });

  it("skips months outside the window", () => {
    assert.equal(calc([award({ validUntil: new Date("2026-05-31") })]).total, 0);
  });

  it("caps stacked discounts at the head charge", () => {
    const r = calc([
      award({ id: "p", scheme: { discountValue: 80 } }),
      award({ id: "f", scheme: { discountType: "FLAT_AMOUNT", discountValue: 500 } }),
    ]);
    assert.equal(r.total, 1000);
  });

  it("respects discounts already booked in the bucket", () => {
    const r = calc([award({ scheme: { discountValue: 50 } })], "2026-06", {
      existingDiscountByHead: new Map([["tuition", 800]]),
    });
    assert.equal(r.total, 200);
  });

  it("is idempotent via appliedKeys", () => {
    const r = calc([award()], "2026-06", { appliedKeys: new Set(["a1:tuition"]) });
    assert.equal(r.total, 0);
  });

  it("one-time flat discount spreads across heads and tracks usage", () => {
    const a = award({
      id: "o",
      durationType: "ONE_TIME",
      oneTimePeriod: "2026-06",
      scheme: { discountType: "FLAT_AMOUNT", discountValue: 1100, targetHeads: ["tuition", "exam"] },
    });
    const r = calc([a]);
    assert.equal(r.total, 1100);
    assert.equal(r.oneTimeUsage.get("o"), 1100);
  });

  it("one-time leftover stops once fully used", () => {
    const a = award({
      durationType: "ONE_TIME",
      oneTimePeriod: null,
      appliedAmount: 1500,
      scheme: { discountType: "FLAT_AMOUNT", discountValue: 1500 },
    });
    assert.equal(calc([a]).total, 0);
  });

  it("recurring flat amount is one total per bucket across heads", () => {
    const a = award({
      scheme: { discountType: "FLAT_AMOUNT", discountValue: 1100, targetHeads: ["tuition", "exam"] },
    });
    const r = calc([a]);
    assert.equal(r.total, 1100);
    assert.deepEqual(r.lines.map((l) => [l.headKey, l.amount]), [["tuition", 1000], ["exam", 100]]);
    assert.equal(r.oneTimeUsage.size, 0);
  });

  it("flat amount with no target heads applies across every charged head", () => {
    const a = award({ scheme: { discountType: "FLAT_AMOUNT", discountValue: 1100, targetHeads: [] } });
    const r = calc([a]);
    assert.equal(r.total, 1100);
    assert.deepEqual(r.lines.map((l) => [l.headKey, l.amount]), [["tuition", 1000], ["exam", 100]]);
  });

  it("recurring flat budget subtracts what the award already posted in the bucket", () => {
    const a = award({
      scheme: { discountType: "FLAT_AMOUNT", discountValue: 1100, targetHeads: ["tuition", "exam"] },
    });
    const r = calc([a], "2026-06", {
      appliedKeys: new Set(["a1:tuition"]),
      existingDiscountByHead: new Map([["tuition", 1000]]),
      appliedByAward: new Map([["a1", 1000]]),
    });
    assert.equal(r.total, 100);
  });

  it("rounds to two decimals", () => {
    const r = computeScholarshipDiscounts({
      chargeLines: [{ headKey: "tuition", label: "T", amount: 333.33 }],
      awards: [award({ scheme: { discountValue: 15 } })],
      period: "2026-06",
      coverageMonth: "2026-06",
    });
    assert.equal(r.total, 50);
  });
});
