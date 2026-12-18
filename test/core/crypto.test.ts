import { beforeAll, describe, expect, it } from "vitest";
import { signToken, verifyToken } from "@/lib/server/core/crypto";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

describe("signed tokens", () => {
  const now = 1_800_000_000_000;

  it("round-trips the payload until it expires", () => {
    const token = signToken("upload", { fileId: "f1" }, 1000, now);
    expect(verifyToken("upload", token, now + 999)).toEqual({ fileId: "f1" });
    expect(verifyToken("upload", token, now + 1000)).toBeNull();
  });

  it("is bound to its purpose", () => {
    expect(verifyToken("invite", signToken("upload", { a: 1 }, 1000, now), now)).toBeNull();
  });

  it("rejects a tampered payload or signature", () => {
    const [body, sig] = signToken("upload", { schoolId: "a" }, 1000, now).split(".") as [string, string];
    const forged = Buffer.from(JSON.stringify({ schoolId: "b", exp: now + 1000 })).toString("base64url");
    expect(verifyToken("upload", `${forged}.${sig}`, now)).toBeNull();
    expect(verifyToken("upload", `${body}.${sig.slice(0, -2)}AA`, now)).toBeNull();
    expect(verifyToken("upload", `${body}`, now)).toBeNull();
    expect(verifyToken("upload", `${body}.${sig}.x`, now)).toBeNull();
  });
});
