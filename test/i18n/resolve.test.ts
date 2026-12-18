import { describe, expect, it } from "vitest";
import { resolveDigitStyle, resolveLocale } from "@/lib/shared/i18n";

describe("resolveLocale", () => {
  it("prefers cookie, then user, then school, then English", () => {
    expect(resolveLocale({ cookie: "ne", user: "en", school: "en" })).toBe("ne");
    expect(resolveLocale({ user: "ne", school: "en" })).toBe("ne");
    expect(resolveLocale({ school: "ne" })).toBe("ne");
    expect(resolveLocale({})).toBe("en");
  });

  it("skips invalid values", () => {
    expect(resolveLocale({ cookie: "fr", user: "", school: "ne" })).toBe("ne");
  });
});

describe("resolveDigitStyle", () => {
  it("follows the language unless chosen", () => {
    expect(resolveDigitStyle("ne")).toBe("nepali");
    expect(resolveDigitStyle("en")).toBe("latin");
    expect(resolveDigitStyle("ne", "latin")).toBe("latin");
    expect(resolveDigitStyle("en", "nepali")).toBe("nepali");
    expect(resolveDigitStyle("en", "bogus")).toBe("latin");
  });
});
