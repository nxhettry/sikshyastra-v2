import { describe, expect, it } from "vitest";
import { loginSchema, parseIdentifier, safeNextPath } from "@/lib/shared/auth";

describe("parseIdentifier", () => {
  it.each([
    ["9812345678", "+9779812345678"],
    ["+9779812345678", "+9779812345678"],
    ["977 981-234-5678", "+9779812345678"],
    [" 98 1234 5678 ", "+9779812345678"],
  ])("reads %j as a phone", (raw, value) => {
    expect(parseIdentifier(raw)).toEqual({ kind: "phone", value });
  });

  it("lower-cases emails and usernames", () => {
    expect(parseIdentifier(" Ram@Koshi.EDU.np ")).toEqual({ kind: "email", value: "ram@koshi.edu.np" });
    expect(parseIdentifier("Ram.K")).toEqual({ kind: "username", value: "ram.k" });
  });

  it("does not take landlines or short numbers for mobiles", () => {
    expect(parseIdentifier("014412345").kind).toBe("username");
    expect(parseIdentifier("98123").kind).toBe("username");
  });
});

describe("safeNextPath", () => {
  it.each([
    [undefined, "/"],
    ["", "/"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["/login", "/"],
    ["/login?next=/x", "/"],
    ["/students?page=2", "/students?page=2"],
  ])("%j → %j", (next, expected) => {
    expect(safeNextPath(next)).toBe(expected);
  });
});

describe("loginSchema", () => {
  it("defaults the flags and refuses unknown fields", () => {
    expect(loginSchema.parse({ identifier: " ram ", password: "x" })).toEqual({ identifier: "ram", password: "x", remember: false, installed: false });
    expect(() => loginSchema.parse({ identifier: "ram", password: "x", role: "admin" })).toThrow();
  });
});
