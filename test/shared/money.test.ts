import { describe, expect, it } from "vitest";
import { formatMoney, fromPaisa, groupLakh, isNegativeMoney, sumMoney, toPaisa } from "@/lib/shared/money";

describe("money", () => {
  it("groups in lakhs", () => {
    expect(groupLakh("1")).toBe("1");
    expect(groupLakh("999")).toBe("999");
    expect(groupLakh("1000")).toBe("1,000");
    expect(groupLakh("123456")).toBe("1,23,456");
    expect(groupLakh("12345678")).toBe("1,23,45,678");
  });

  it("formats as the design shows", () => {
    expect(formatMoney("123456")).toBe("Rs 1,23,456.00");
    expect(formatMoney("26544.5")).toBe("Rs 26,544.50");
    expect(formatMoney("-1000.00")).toBe("−Rs 1,000.00");
    expect(formatMoney("0")).toBe("Rs 0.00");
    expect(formatMoney("120000", { decimals: false })).toBe("Rs 1,20,000");
    expect(formatMoney("1500", { symbol: false })).toBe("1,500.00");
    expect(formatMoney("1500", { nepaliDigits: true })).toBe("Rs १,५००.००");
  });

  it("accepts Decimal-like values and bigint rupees", () => {
    expect(formatMoney({ toFixed: () => "30000.00" })).toBe("Rs 30,000.00");
    expect(formatMoney(5n)).toBe("Rs 5.00");
  });

  it("sums in paisa without float drift", () => {
    expect(sumMoney(["0.10", "0.20"])).toBe("0.30");
    expect(sumMoney(["30000.00", "25000.00", "12456.00", "31000", "25000"])).toBe("123456.00");
    expect(sumMoney([])).toBe("0.00");
    expect(sumMoney(["-1000", "500.5"])).toBe("-499.50");
  });

  it("round-trips paisa", () => {
    expect(toPaisa("1234.5")).toBe(123450n);
    expect(fromPaisa(123450n)).toBe("1234.50");
    expect(fromPaisa(-5n)).toBe("-0.05");
    expect(isNegativeMoney("-0.01")).toBe(true);
  });

  it("rejects anything that is not a 2-decimal amount", () => {
    for (const bad of ["", "abc", "1.234", "1e5", "1,000", "--1"]) expect(() => toPaisa(bad)).toThrow(RangeError);
  });
});
