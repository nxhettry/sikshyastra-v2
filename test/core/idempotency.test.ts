import { describe, expect, it } from "vitest";
import { canonicalJson, idempotencyKeyFrom, requestHash } from "@/lib/server/core/idempotency";

describe("canonicalJson", () => {
  it("sorts keys at every depth and drops undefined", () => {
    expect(canonicalJson({ b: 1, a: { d: [2, { z: 1, y: undefined }], c: null } })).toBe(
      '{"a":{"c":null,"d":[2,{"z":1}]},"b":1}',
    );
  });
});

describe("requestHash", () => {
  it("is equal for reordered bodies and differs by route, method or content", () => {
    const base = requestHash("post", "/api/receipts", { amount: "100.00", studentId: "s1" });
    expect(requestHash("POST", "/api/receipts", { studentId: "s1", amount: "100.00" }).equals(base)).toBe(true);
    expect(requestHash("POST", "/api/refunds", { amount: "100.00", studentId: "s1" }).equals(base)).toBe(false);
    expect(requestHash("PUT", "/api/receipts", { amount: "100.00", studentId: "s1" }).equals(base)).toBe(false);
    expect(requestHash("POST", "/api/receipts", { amount: "100.01", studentId: "s1" }).equals(base)).toBe(false);
    expect(base).toHaveLength(32);
  });
});

describe("idempotencyKeyFrom", () => {
  const req = (key?: string) => new Request("https://x.test", { headers: key ? { "idempotency-key": key } : {} });

  it("accepts a well-formed key", () => {
    expect(idempotencyKeyFrom(req("0b6f5c1e-2d4f-4a8b-9c3d-7e1f2a3b4c5d"))).toBe("0b6f5c1e-2d4f-4a8b-9c3d-7e1f2a3b4c5d");
  });

  it("refuses missing, short and malformed keys", () => {
    expect(() => idempotencyKeyFrom(req())).toThrow(/required/);
    expect(() => idempotencyKeyFrom(req("short"))).toThrow(/8–128/);
    expect(() => idempotencyKeyFrom(req("has spaces in it"))).toThrow(/8–128/);
  });
});
