import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/server/core/errors";
import { assertUpdated, atVersion, nextVersion } from "@/lib/server/core/version";
import { versioned } from "@/lib/shared/version";

describe("optimistic version helpers", () => {
  it("builds the where and data fragments", () => {
    expect(atVersion({ id: "a", schoolId: "s" }, 3)).toEqual({ id: "a", schoolId: "s", version: 3 });
    expect(nextVersion).toEqual({ version: { increment: 1 } });
  });

  it("turns a zero-row update into a 409 STALE_VERSION", () => {
    expect(() => assertUpdated({ count: 1 })).not.toThrow();
    try {
      assertUpdated({ count: 0 });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect(err).toMatchObject({ status: 409, code: "CONFLICT", details: { reason: "STALE_VERSION" } });
    }
  });

  it("validates the client's version", () => {
    expect(versioned.parse({ version: 0 })).toEqual({ version: 0 });
    expect(versioned.safeParse({ version: -1 }).success).toBe(false);
    expect(versioned.safeParse({ version: 1.5 }).success).toBe(false);
  });
});
