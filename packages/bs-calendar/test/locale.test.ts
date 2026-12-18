import { describe, expect, it } from "vitest";
import {
  academicSessionName,
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  bsMonthNameIn,
  formatBsIn,
  formatBsMonthIn,
  fromNepaliDigits,
  parseAcademicSessionName,
  toNepaliDigits,
  WEEKDAY_SHORT,
  WEEKDAY_SHORT_NE,
} from "../src";

describe("Nepali digits", () => {
  it("converts every digit both ways and keeps other characters", () => {
    expect(toNepaliDigits("2083/84 Rs 1,23,456.07")).toBe("२०८३/८४ Rs १,२३,४५६.०७");
    expect(toNepaliDigits(9)).toBe("९");
    expect(fromNepaliDigits("२०८३-०९-०३")).toBe("2083-09-03");
    expect(fromNepaliDigits(toNepaliDigits("0123456789"))).toBe("0123456789");
  });
});

describe("Nepali names", () => {
  it("has one Nepali name per month and weekday", () => {
    expect(BS_MONTH_NAMES_NE).toHaveLength(BS_MONTH_NAMES.length);
    expect(WEEKDAY_SHORT_NE).toHaveLength(WEEKDAY_SHORT.length);
  });

  it("names months in either language", () => {
    expect(bsMonthNameIn(9)).toBe("Poush");
    expect(bsMonthNameIn(9, "ne")).toBe("पुस");
    expect(() => bsMonthNameIn(13, "ne")).toThrow(RangeError);
  });
});

describe("localized BS formatting", () => {
  const date = { year: 2083, month: 9, day: 3 };

  it("formats English with Latin digits by default", () => {
    expect(formatBsIn(date)).toBe("3 Poush 2083");
    expect(formatBsMonthIn({ year: 2083, month: 9 })).toBe("Poush 2083");
  });

  it("formats Nepali with Nepali digits by default", () => {
    expect(formatBsIn(date, { locale: "ne" })).toBe("३ पुस २०८३");
    expect(formatBsMonthIn({ year: 2083, month: 9 }, { locale: "ne" })).toBe("पुस २०८३");
  });

  it("lets the user choose digits independently of language", () => {
    expect(formatBsIn(date, { locale: "ne", nepaliDigits: false })).toBe("3 पुस 2083");
    expect(formatBsIn(date, { locale: "en", nepaliDigits: true })).toBe("३ Poush २०८३");
  });
});

describe("academic sessions", () => {
  it("share the fiscal-year label format", () => {
    expect(academicSessionName(2083)).toBe("2083/84");
    expect(academicSessionName(2099)).toBe("2099/00");
    expect(parseAcademicSessionName("2083/84")).toBe(2083);
    expect(parseAcademicSessionName("2083/85")).toBeNull();
  });
});
