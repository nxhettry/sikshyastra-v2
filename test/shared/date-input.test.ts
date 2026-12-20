import { describe, expect, it } from "vitest";
import { BS_FIRST_DAY, BS_LAST_DAY, addDays } from "@sikshyastra/bs-calendar";
import { formatAd, formatTypedDate, parseTypedDate } from "@/lib/shared/date-input";

describe("typed dates", () => {
  it("reads BS dates in the usual separators and Nepali digits", () => {
    const key = parseTypedDate("2083-09-03", "BS");
    expect(key).toBe("2026-12-18");
    expect(parseTypedDate("2083/9/3", "BS")).toBe(key);
    expect(parseTypedDate(" 2083.9.3 ", "BS")).toBe(key);
    expect(parseTypedDate("२०८३-०९-०३", "BS")).toBe(key);
  });

  it("reads AD dates", () => {
    expect(parseTypedDate("2026-12-18", "AD")).toBe("2026-12-18");
    expect(parseTypedDate("2026/1/5", "AD")).toBe("2026-01-05");
  });

  it("rejects dates that do not exist", () => {
    expect(parseTypedDate("2083-13-01", "BS")).toBeNull();
    expect(parseTypedDate("2083-09-33", "BS")).toBeNull();
    expect(parseTypedDate("2026-02-30", "AD")).toBeNull();
    expect(parseTypedDate("18 Dec 2026", "AD")).toBeNull();
    expect(parseTypedDate("", "BS")).toBeNull();
  });

  it("rejects AD dates outside the BS table", () => {
    expect(parseTypedDate(addDays(BS_FIRST_DAY, -1), "AD")).toBeNull();
    expect(parseTypedDate(addDays(BS_LAST_DAY, 1), "AD")).toBeNull();
    expect(parseTypedDate(BS_LAST_DAY, "AD")).toBe(BS_LAST_DAY);
  });

  it("formats a day key back in either calendar", () => {
    expect(formatTypedDate("2026-12-18", "BS")).toBe("2083-09-03");
    expect(formatTypedDate("2026-12-18", "AD")).toBe("2026-12-18");
    expect(formatAd("2026-12-18")).toBe("Dec 18, 2026");
  });
});
