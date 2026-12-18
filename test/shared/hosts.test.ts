import { describe, expect, it } from "vitest";
import { classifyHost, isValidSlug, slugFromAddress } from "@/lib/shared/hosts";

const D = "sikshyastra.com";

describe("classifyHost", () => {
  it.each([
    ["sikshyastra.com", { kind: "site" }],
    ["SIKSHYASTRA.com.", { kind: "site" }],
    ["www.sikshyastra.com", { kind: "www" }],
    ["console.sikshyastra.com", { kind: "console" }],
    ["koshivalley.sikshyastra.com", { kind: "school", slug: "koshivalley" }],
    ["api.sikshyastra.com", { kind: "unknown" }],
    ["a.b.sikshyastra.com", { kind: "unknown" }],
    ["x.sikshyastra.com", { kind: "unknown" }],
    ["evil-sikshyastra.com", { kind: "custom", host: "evil-sikshyastra.com" }],
    ["portal.koshivalley.edu.np", { kind: "custom", host: "portal.koshivalley.edu.np" }],
    ["127.0.0.1:3000", { kind: "unknown" }],
    ["localhost:3000", { kind: "unknown" }],
    ["", { kind: "unknown" }],
    ["bad host", { kind: "unknown" }],
  ])("%s", (host, expected) => {
    expect(classifyHost(host, D)).toEqual(expected);
  });

  it("handles a domain with a port (local dev)", () => {
    expect(classifyHost("koshi.lvh.me:3000", "lvh.me:3000")).toEqual({ kind: "school", slug: "koshi" });
    expect(classifyHost("lvh.me:3000", "lvh.me:3000")).toEqual({ kind: "site" });
  });
});

describe("slugs", () => {
  it.each([
    ["koshi", true],
    ["koshi-valley-2", true],
    ["ko", false],
    ["-koshi", false],
    ["koshi--valley", false],
    ["Koshi", false],
    ["www", false],
    ["console", false],
    ["a".repeat(31), false],
  ])("%s valid=%s", (slug, ok) => {
    expect(isValidSlug(slug)).toBe(ok);
  });

  it.each([
    ["koshivalley", "koshivalley"],
    ["  KoshiValley ", "koshivalley"],
    ["koshivalley.sikshyastra.com", "koshivalley"],
    ["https://koshivalley.sikshyastra.com/login?x=1", "koshivalley"],
    ["console.sikshyastra.com", null],
    ["koshi valley", null],
    ["", null],
  ])("address %s → %s", (input, slug) => {
    expect(slugFromAddress(input, D)).toBe(slug);
  });

  it("strips the dev domain with or without its port", () => {
    expect(slugFromAddress("koshi.lvh.me:3000", "lvh.me:3000")).toBe("koshi");
    expect(slugFromAddress("koshi.lvh.me", "lvh.me:3000")).toBe("koshi");
  });
});
