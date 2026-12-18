import { describe, expect, it } from "vitest";
import { BS_CALENDAR, type BsYearRow } from "../src/data";
import {
  addDays,
  BS_FIRST_DAY,
  BS_LAST_DAY,
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  bsMonthGrid,
  bsMonthLength,
  bsMonthRange,
  bsToDayKey,
  compareBsMonth,
  dayKeyToBs,
  dayOfWeek,
  diffDays,
  fiscalYearLabel,
  fiscalYearMonths,
  fiscalYearName,
  fiscalYearOfBsMonth,
  fiscalYearRange,
  fiscalYearStartOf,
  formatBs,
  formatBsMonth,
  formatBsNumeric,
  instantToBs,
  isBsDate,
  nextBsMonth,
  parseBsNumeric,
  parseFiscalYearName,
  previousBsMonth,
} from "../src";

describe("BS calendar table", () => {
  it("is contiguous: each year starts the day after the previous one ends", () => {
    for (let i = 1; i < BS_CALENDAR.length; i++) {
      const [prevYear, prevStart, prevMonths] = BS_CALENDAR[i - 1] as BsYearRow;
      const [year, start, months] = BS_CALENDAR[i] as BsYearRow;
      expect(year).toBe(prevYear + 1);
      expect(diffDays(prevStart, start)).toBe(prevMonths.reduce((s, n) => s + n, 0));
      expect(months).toHaveLength(12);
      for (const len of months) {
        expect(len).toBeGreaterThanOrEqual(29);
        expect(len).toBeLessThanOrEqual(32);
      }
    }
  });

  it("round-trips every day of every supported year", () => {
    let checked = 0;
    let expected = BS_FIRST_DAY;
    for (let year = BS_MIN_YEAR; year <= BS_MAX_YEAR; year++) {
      for (let month = 1; month <= 12; month++) {
        for (let day = 1; day <= bsMonthLength(year, month); day++) {
          const key = bsToDayKey({ year, month, day });
          expect(key).toBe(expected);
          expect(dayKeyToBs(key)).toEqual({ year, month, day });
          expected = addDays(expected, 1);
          checked++;
        }
      }
    }
    expect(addDays(expected, -1)).toBe(BS_LAST_DAY);
    expect(checked).toBeGreaterThan(32_000);
  });

  it.each([
    // [AD day key, BS] — known dates pinned against nepali-date-converter.
    ["2026-04-14", { year: 2083, month: 1, day: 1 }],
    ["2026-07-17", { year: 2083, month: 4, day: 1 }],
    ["2026-09-29", { year: 2083, month: 6, day: 13 }],
    ["2026-12-04", { year: 2083, month: 8, day: 18 }], // the design's sample "18 Mangsir 2083 / Dec 4, 2026"
    ["2020-07-16", { year: 2077, month: 4, day: 1 }],
    ["2021-07-16", { year: 2078, month: 4, day: 1 }],
    ["1943-04-14", { year: 2000, month: 1, day: 1 }],
  ])("%s is BS %o", (key, bs) => {
    expect(dayKeyToBs(key)).toEqual(bs);
    expect(bsToDayKey(bs)).toBe(key);
  });

  it("has the BS 2083 month lengths", () => {
    expect(Array.from({ length: 12 }, (_, i) => bsMonthLength(2083, i + 1))).toEqual([
      31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30,
    ]);
  });

  it("rolls Chaitra into the next Baisakh", () => {
    const lastChaitra = bsToDayKey({ year: 2082, month: 12, day: bsMonthLength(2082, 12) });
    expect(addDays(lastChaitra, 1)).toBe(bsToDayKey({ year: 2083, month: 1, day: 1 }));
  });

  it("rejects dates that do not exist or are outside the table", () => {
    expect(() => bsToDayKey({ year: 2083, month: 8, day: 30 })).toThrow(RangeError); // Mangsir 2083 has 29 days
    expect(() => bsToDayKey({ year: 2083, month: 13, day: 1 })).toThrow(RangeError);
    expect(() => bsToDayKey({ year: 2083, month: 1, day: 0 })).toThrow(RangeError);
    expect(() => bsToDayKey({ year: 2083.5, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => bsToDayKey({ year: BS_MAX_YEAR + 1, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => dayKeyToBs(addDays(BS_FIRST_DAY, -1))).toThrow(RangeError);
    expect(() => dayKeyToBs(addDays(BS_LAST_DAY, 1))).toThrow(RangeError);
    expect(() => dayKeyToBs("2026-02-30x")).toThrow(RangeError);
  });

  it("isBsDate never throws", () => {
    expect(isBsDate({ year: 2083, month: 8, day: 29 })).toBe(true);
    expect(isBsDate({ year: 2083, month: 8, day: 30 })).toBe(false);
    expect(isBsDate({ year: 1999, month: 1, day: 1 })).toBe(false);
    expect(isBsDate({ year: 2083, month: 0, day: 1 })).toBe(false);
    expect(isBsDate({ year: NaN, month: 1, day: 1 })).toBe(false);
  });

  it("finds the BS date of an instant by its Nepal day", () => {
    // 2026-12-03 18:15 UTC is already 4 Dec 00:00 in Nepal.
    expect(instantToBs(new Date("2026-12-03T18:14:59.999Z"))).toEqual({ year: 2083, month: 8, day: 17 });
    expect(instantToBs(new Date("2026-12-03T18:15:00.000Z"))).toEqual({ year: 2083, month: 8, day: 18 });
  });
});

describe("BS months", () => {
  it("gives month ranges", () => {
    expect(bsMonthRange(2083, 6)).toEqual({ from: "2026-09-17", to: "2026-10-17" });
    expect(bsMonthRange(2083, 8)).toEqual({ from: "2026-11-17", to: "2026-12-15" });
  });

  it("steps across the year boundary", () => {
    expect(previousBsMonth(2083, 1)).toEqual({ year: 2082, month: 12 });
    expect(previousBsMonth(2083, 8)).toEqual({ year: 2083, month: 7 });
    expect(nextBsMonth(2082, 12)).toEqual({ year: 2083, month: 1 });
    expect(nextBsMonth(2083, 8)).toEqual({ year: 2083, month: 9 });
    expect(compareBsMonth({ year: 2082, month: 12 }, { year: 2083, month: 1 })).toBeLessThan(0);
    expect(compareBsMonth({ year: 2083, month: 8 }, { year: 2083, month: 8 })).toBe(0);
  });

  it("lays a month out in Sunday-first weeks", () => {
    const grid = bsMonthGrid(2083, 8);
    // 1 Mangsir 2083 = 2026-11-17, a Tuesday.
    expect(dayOfWeek("2026-11-17")).toBe(2);
    expect(grid[0]?.slice(0, 3)).toEqual([null, null, { key: "2026-11-17", bsDay: 1, adDay: 17 }]);
    const days = grid.flat().filter((c) => c !== null);
    expect(days).toHaveLength(29);
    expect(days.at(-1)).toEqual({ key: "2026-12-15", bsDay: 29, adDay: 15 });
    for (const week of grid) expect(week).toHaveLength(7);
    expect(grid.at(-1)!.some((c) => c !== null)).toBe(true);
  });
});

describe("fiscal years", () => {
  it("runs 1 Shrawan to the last day of Ashadh", () => {
    expect(fiscalYearRange(2083)).toEqual({ from: "2026-07-17", to: "2027-07-16" });
    expect(fiscalYearRange(2082)).toEqual({ from: "2025-07-17", to: "2026-07-16" });
  });

  it("names and labels fiscal years", () => {
    expect(fiscalYearName(2083)).toBe("2083/84");
    expect(fiscalYearName(2099)).toBe("2099/00");
    expect(fiscalYearLabel(2083)).toBe("FY 2083/84");
    expect(parseFiscalYearName("2083/84")).toBe(2083);
    expect(parseFiscalYearName(" FY 2083/84 ")).toBe(2083);
    expect(parseFiscalYearName("2099/00")).toBe(2099);
    expect(parseFiscalYearName("2083/85")).toBeNull();
    expect(parseFiscalYearName("83/84")).toBeNull();
  });

  it("finds the fiscal year of a day on both sides of the boundary", () => {
    expect(fiscalYearStartOf("2026-07-16")).toBe(2082);
    expect(fiscalYearStartOf("2026-07-17")).toBe(2083);
    expect(fiscalYearOfBsMonth({ year: 2083, month: 3 })).toBe(2082);
    expect(fiscalYearOfBsMonth({ year: 2083, month: 4 })).toBe(2083);
  });

  it("lists the 12 months Shrawan → Ashadh", () => {
    const months = fiscalYearMonths(2083);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ year: 2083, month: 4 });
    expect(months[8]).toEqual({ year: 2083, month: 12 });
    expect(months[9]).toEqual({ year: 2084, month: 1 });
    expect(months[11]).toEqual({ year: 2084, month: 3 });
  });
});

describe("formatting", () => {
  it("formats and parses BS dates", () => {
    expect(formatBs({ year: 2083, month: 8, day: 18 })).toBe("18 Mangsir 2083");
    expect(formatBsMonth({ year: 2083, month: 9 })).toBe("Poush 2083");
    expect(formatBsNumeric({ year: 2083, month: 8, day: 5 })).toBe("2083-08-05");
    expect(parseBsNumeric("2083-08-05")).toEqual({ year: 2083, month: 8, day: 5 });
    expect(parseBsNumeric("2083/8/5")).toEqual({ year: 2083, month: 8, day: 5 });
    expect(parseBsNumeric("2083-08-30")).toBeNull();
    expect(parseBsNumeric("18 Mangsir 2083")).toBeNull();
  });
});
