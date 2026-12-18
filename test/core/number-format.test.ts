import { describe, expect, it } from "vitest";
import { checkNumberTemplate, resolveNumberTemplate } from "@/lib/shared/number-format";

describe("checkNumberTemplate", () => {
  it.each([
    ["RCT-{FY}-{SEQ:5}", true],
    ["{PROG}/{BATCH}/{SEQ}", true],
    ["RCT-{FY}", false],
    ["{SEQ}-{SEQ:2}", false],
    ["{SEQ:0}", false],
    ["{FOO}-{SEQ}", false],
    ["{FY:2}-{SEQ}", false],
  ])("%s → %s", (template, ok) => {
    expect(checkNumberTemplate(template).ok).toBe(ok);
  });
});

describe("resolveNumberTemplate", () => {
  it("keys the counter by everything but SEQ and pads the number", () => {
    const r = resolveNumberTemplate("RCT-{FY}-{SEQ:5}", { FY: "2083/84" });
    expect(r.key).toBe("RCT-2083/84-{SEQ}");
    expect(r.format(42)).toBe("RCT-2083/84-00042");
    expect(r.format(123456)).toBe("RCT-2083/84-123456");
  });

  it("a new fiscal year is a new counter", () => {
    expect(resolveNumberTemplate("RCT-{FY}-{SEQ:5}", { FY: "2084/85" }).key).not.toBe(
      resolveNumberTemplate("RCT-{FY}-{SEQ:5}", { FY: "2083/84" }).key,
    );
  });

  it("changing only the padding keeps the counter", () => {
    expect(resolveNumberTemplate("RCT-{FY}-{SEQ:6}", { FY: "2083/84" }).key).toBe(
      resolveNumberTemplate("RCT-{FY}-{SEQ:5}", { FY: "2083/84" }).key,
    );
  });

  it("refuses missing token values", () => {
    expect(() => resolveNumberTemplate("SYM-{PROG}-{BSYY}-{SEQ}", { PROG: "DCE" })).toThrow("{BSYY}");
  });
});
