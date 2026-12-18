import { afterAll, describe, expect, it } from "vitest";
import {
  dateColumnToDayKey,
  dateColumnWindow,
  dayEnd,
  dayKeyToDateColumn,
  dayNoon,
  dayStart,
  dayWindow,
  eachDay,
  formatClockTime,
  instantToDayKey,
  isDayKey,
  isDayRange,
  isInstantInRange,
  lastDaysRange,
  matchPreset,
  nepalClock,
  nepalInstant,
  orderedRange,
  parseClockTime,
  RANGE_PRESETS,
  rangeLength,
  rangeWindow,
  resolvePreset,
  todayKey,
} from "../src";

/** Nepal instant helper: npt("2026-09-29T23:59:59.999"). */
const npt = (local: string) => new Date(`${local}+05:45`);

const TIMEZONES = ["UTC", "Asia/Kathmandu", "Australia/Sydney", "America/New_York", "Pacific/Kiritimati"];
const originalTz = process.env.TZ;
afterAll(() => {
  process.env.TZ = originalTz;
});

// Every assertion runs once per host timezone: results must not depend on it.
describe.each(TIMEZONES)("host timezone %s", (tz) => {
  const setTz = () => {
    process.env.TZ = tz;
  };

  describe("which Nepal day an instant belongs to", () => {
    it.each([
      ["2026-09-29T00:00:00.000", "2026-09-29"],
      ["2026-09-29T05:44:59.999", "2026-09-29"], // the UTC-midnight trap
      ["2026-09-29T23:59:59.999", "2026-09-29"],
      ["2026-09-30T00:00:00.000", "2026-09-30"],
    ])("%s NPT → %s", (local, key) => {
      setTz();
      expect(instantToDayKey(npt(local))).toBe(key);
    });

    it("splits at 18:15 UTC", () => {
      setTz();
      expect(instantToDayKey(new Date("2026-09-28T18:14:59.999Z"))).toBe("2026-09-28");
      expect(instantToDayKey(new Date("2026-09-28T18:15:00.000Z"))).toBe("2026-09-29");
      expect(todayKey(new Date("2026-12-06T18:15:00.000Z"))).toBe("2026-12-07");
    });
  });

  describe("day boundaries", () => {
    it("start, end and noon of a Nepal day", () => {
      setTz();
      expect(dayStart("2026-12-07").toISOString()).toBe("2026-12-06T18:15:00.000Z");
      expect(dayEnd("2026-12-07").toISOString()).toBe("2026-12-07T18:14:59.999Z");
      expect(dayNoon("2026-12-07").toISOString()).toBe("2026-12-07T06:15:00.000Z");
      expect(instantToDayKey(dayNoon("2026-12-07"))).toBe("2026-12-07");
    });

    it("a range of days is 00:00 of the first to 24:00 of the last", () => {
      setTz();
      const w = rangeWindow({ from: "2026-09-28", to: "2026-10-09" });
      expect(w.gte.toISOString()).toBe("2026-09-27T18:15:00.000Z");
      expect(w.lt.toISOString()).toBe("2026-10-09T18:15:00.000Z");
      const one = dayWindow("2026-09-29");
      expect(one.lt.getTime() - one.gte.getTime()).toBe(24 * 3600 * 1000);
    });

    it("@db.Date columns are bounded at UTC midnight", () => {
      setTz();
      const w = dateColumnWindow({ from: "2026-09-28", to: "2026-09-29" });
      expect(w.gte.toISOString()).toBe("2026-09-28T00:00:00.000Z");
      expect(w.lt.toISOString()).toBe("2026-09-30T00:00:00.000Z");
      expect(dayKeyToDateColumn("2026-09-28").toISOString()).toBe("2026-09-28T00:00:00.000Z");
      expect(dateColumnToDayKey(new Date("2026-09-28T00:00:00.000Z"))).toBe("2026-09-28");
    });

    it("an instant is in a range by its Nepal day", () => {
      setTz();
      const r = { from: "2026-09-29", to: "2026-09-29" };
      expect(isInstantInRange(new Date("2026-09-28T18:15:00.000Z"), r)).toBe(true);
      expect(isInstantInRange(new Date("2026-09-28T18:14:59.999Z"), r)).toBe(false);
    });
  });

  describe("presets", () => {
    const now = npt("2026-09-29T14:00:00"); // Tuesday, 13 Ashwin 2083

    it("Today and Yesterday", () => {
      setTz();
      expect(resolvePreset("today", now)).toEqual({ from: "2026-09-29", to: "2026-09-29" });
      expect(resolvePreset("yesterday", now)).toEqual({ from: "2026-09-28", to: "2026-09-28" });
    });

    it("This week starts on Sunday", () => {
      setTz();
      expect(resolvePreset("this_week", now)).toEqual({ from: "2026-09-27", to: "2026-09-29" });
      expect(resolvePreset("last_7_days", now)).toEqual({ from: "2026-09-23", to: "2026-09-29" });
    });

    it("This month = Ashwin 1 → today; Last month = all of Bhadra", () => {
      setTz();
      expect(resolvePreset("this_month", now)).toEqual({ from: "2026-09-17", to: "2026-09-29" });
      expect(resolvePreset("last_month", now)).toEqual({ from: "2026-08-17", to: "2026-09-16" });
    });

    it("Fiscal year presets", () => {
      setTz();
      expect(resolvePreset("this_fy", now)).toEqual({ from: "2026-07-17", to: "2026-09-29" });
      expect(resolvePreset("last_fy", now)).toEqual({ from: "2025-07-17", to: "2026-07-16" });
    });

    it("'today' just after midnight NPT is already the new day", () => {
      setTz();
      expect(resolvePreset("today", npt("2026-09-30T00:00:30"))).toEqual({ from: "2026-09-30", to: "2026-09-30" });
    });

    it("Last month in Baisakh is the previous year's Chaitra", () => {
      setTz();
      expect(resolvePreset("last_month", npt("2026-04-20T10:00:00"))).toEqual({ from: "2026-03-15", to: "2026-04-13" });
    });

    it("every preset ends no later than today and is ordered", () => {
      setTz();
      for (const p of RANGE_PRESETS) {
        const r = resolvePreset(p, now);
        expect(isDayRange(r)).toBe(true);
        expect(r.to <= "2026-09-29").toBe(true);
      }
    });

    it("matches a range back to its preset", () => {
      setTz();
      expect(matchPreset({ from: "2026-09-17", to: "2026-09-29" }, RANGE_PRESETS, now)).toBe("this_month");
      expect(matchPreset({ from: "2026-09-29", to: "2026-09-29" }, ["yesterday", "today"], now)).toBe("today");
      expect(matchPreset({ from: "2026-09-01", to: "2026-09-29" }, RANGE_PRESETS, now)).toBeNull();
    });
  });

  describe("Nepal clock", () => {
    it("reads wall-clock day, weekday and minute", () => {
      setTz();
      expect(nepalClock(npt("2026-12-07T23:30:00"))).toEqual({ day: "2026-12-07", weekday: 1, minute: 23 * 60 + 30 });
      expect(nepalClock(npt("2026-12-08T00:05:00"))).toEqual({ day: "2026-12-08", weekday: 2, minute: 5 });
    });

    it("builds the instant of a wall-clock time", () => {
      setTz();
      expect(nepalInstant("2026-12-07", 23 * 60).toISOString()).toBe("2026-12-07T17:15:00.000Z");
      expect(nepalInstant("2026-12-08", 6 * 60).getTime()).toBe(npt("2026-12-08T06:00:00").getTime());
      expect(() => nepalInstant("2026-12-08", 1440)).toThrow(RangeError);
    });
  });
});

describe("day keys and ranges", () => {
  it("isDayKey accepts only real calendar dates", () => {
    expect(isDayKey("2026-02-28")).toBe(true);
    expect(isDayKey("2028-02-29")).toBe(true);
    expect(isDayKey("2026-02-29")).toBe(false);
    expect(isDayKey("2026-2-28")).toBe(false);
    expect(isDayKey("2026-02-28T00:00:00Z")).toBe(false);
    expect(isDayKey(20260228)).toBe(false);
  });

  it("isDayRange needs two valid keys in order", () => {
    expect(isDayRange({ from: "2026-09-01", to: "2026-09-01" })).toBe(true);
    expect(isDayRange({ from: "2026-09-02", to: "2026-09-01" })).toBe(false);
    expect(isDayRange({ from: "2026-09-01" })).toBe(false);
    expect(isDayRange(null)).toBe(false);
  });

  it("eachDay lists every day once, across a month end", () => {
    expect(eachDay({ from: "2026-09-29", to: "2026-10-02" })).toEqual(["2026-09-29", "2026-09-30", "2026-10-01", "2026-10-02"]);
    expect(rangeLength({ from: "2026-09-29", to: "2026-09-29" })).toBe(1);
    expect(() => eachDay({ from: "2026-10-02", to: "2026-09-29" })).toThrow(RangeError);
    expect(orderedRange("2026-10-02", "2026-09-29")).toEqual({ from: "2026-09-29", to: "2026-10-02" });
  });

  it("lastDaysRange: days=1 is today alone", () => {
    const now = npt("2026-09-29T14:00:00");
    expect(lastDaysRange(1, now)).toEqual({ from: "2026-09-29", to: "2026-09-29" });
    expect(() => lastDaysRange(0, now)).toThrow(RangeError);
  });

  it("clock times", () => {
    expect(parseClockTime("23:00")).toBe(1380);
    expect(parseClockTime("06:05")).toBe(365);
    expect(parseClockTime("24:00")).toBeNull();
    expect(formatClockTime(365)).toBe("06:05");
  });
});
