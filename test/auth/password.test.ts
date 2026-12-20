import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/server/auth/password";

describe("passwords", () => {
  it("hashes with argon2id and verifies", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verifyPassword(hash, "correct horse")).toEqual({ ok: true, needsRehash: false });
    expect((await verifyPassword(hash, "wrong horse")).ok).toBe(false);
  });

  it("accepts v1 bcrypt hashes and asks for a rehash", async () => {
    const v1 = await bcrypt.hash("from v1", 4);
    expect(await verifyPassword(v1, "from v1")).toEqual({ ok: true, needsRehash: true });
    expect((await verifyPassword(v1, "nope")).ok).toBe(false);
  });

  it("asks for a rehash when argon2 parameters are older", async () => {
    const { hash } = await import("@node-rs/argon2");
    const weak = await hash("pw", { algorithm: 2, memoryCost: 4096, timeCost: 1, parallelism: 1 });
    expect(await verifyPassword(weak, "pw")).toEqual({ ok: true, needsRehash: true });
  });

  it("treats an unreadable hash as a wrong password", async () => {
    expect(await verifyPassword("not-a-hash", "x")).toEqual({ ok: false, needsRehash: false });
  });

  it("burns a check without throwing", async () => {
    await expect(burnPasswordCheck("anything")).resolves.toBeUndefined();
  });
});
