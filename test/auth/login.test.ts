import bcrypt from "bcryptjs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/server/auth/password";
import { purgeAuthHistory } from "@/lib/server/auth/purge";
import { LOCKOUT_AFTER, login, logout, RATE_LIMIT, resolveSession } from "@/lib/server/auth/service";
import { db } from "@/lib/server/core/db";
import { AppError } from "@/lib/server/core/errors";
import type { RequestMeta } from "@/lib/server/core/request";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

const PASSWORD = "Koshi@2083";
const meta: RequestMeta = { requestId: "req-1", ip: "203.0.113.7", userAgent: "vitest" };
const HOUR = 3_600_000;

let a: string;
let b: string;
let userA: string;
let passwordHash: string;

const addUser = (schoolId: string, data: { phone?: string; username?: string; email?: string; status?: "ACTIVE" | "DISABLED" | "INVITED"; passwordHash?: string | null }) =>
  runWithSchool(schoolId, async () =>
    (
      await db().user.create({
        data: {
          schoolId,
          kind: "STAFF",
          nameEn: "Anju Thapa",
          status: data.status ?? "ACTIVE",
          phone: data.phone,
          username: data.username,
          email: data.email,
          passwordHash: data.passwordHash === undefined ? passwordHash : data.passwordHash,
        },
      })
    ).id,
  );

const codeOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (err) {
    return err instanceof AppError ? err.code : String(err);
  }
  return "OK";
};

const inA = <T>(fn: () => Promise<T>) => runWithSchool(a, fn);

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
  userA = await addUser(a, { phone: "+9779812345678", username: "anju", email: "anju@koshi.edu.np" });
});

describe("login", () => {
  it("signs in by phone, username or email and opens a session", async () => {
    for (const identifier of ["9812345678", "ANJU", "Anju@Koshi.edu.np"]) {
      const out = await inA(() => login({ identifier, password: PASSWORD }, meta));
      expect(out.user).toMatchObject({ id: userA, nameEn: "Anju Thapa", mustChangePassword: false });
      expect(out.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(out.cookieExpiresAt).toBeNull();
    }
    const rows = await inA(() => db().session.findMany());
    expect(rows).toHaveLength(3);
    expect(rows.every((s) => s.client === "WEB" && !s.remember && s.ip === meta.ip)).toBe(true);
    // Only the token's hash is stored.
    expect(rows.every((s) => s.tokenHash.length === 32)).toBe(true);
  });

  it("records the attempt and the activity, and resets failure counters", async () => {
    await inA(() => db().user.update({ where: { id: userA }, data: { failedLogins: 3 } }));
    await inA(() => login({ identifier: "anju", password: PASSWORD }, meta));
    const [user, attempts, activity] = await inA(() =>
      Promise.all([
        db().user.findUniqueOrThrow({ where: { id: userA } }),
        db().loginAttempt.findMany(),
        db().activityLog.findMany({ where: { action: "auth.login" } }),
      ]),
    );
    expect(user.failedLogins).toBe(0);
    expect(user.lastLoginAt).not.toBeNull();
    expect(attempts).toMatchObject([{ success: true, userId: userA }]);
    expect(activity).toHaveLength(1);
  });

  it("gives remembered web and installed-app sessions their longer lifetimes", async () => {
    const now = new Date("2026-12-20T06:00:00Z");
    const remembered = await inA(() => login({ identifier: "anju", password: PASSWORD, remember: true }, meta, now));
    const pwa = await inA(() => login({ identifier: "anju", password: PASSWORD, installed: true }, meta, now));
    expect(remembered.cookieExpiresAt?.getTime()).toBe(now.getTime() + 30 * 24 * HOUR);
    expect(pwa.cookieExpiresAt?.getTime()).toBe(now.getTime() + 60 * 24 * HOUR);
    const clients = await inA(() => db().session.findMany({ select: { client: true, remember: true }, orderBy: { createdAt: "asc" } }));
    expect(clients).toEqual([
      { client: "WEB", remember: true },
      { client: "PWA", remember: false },
    ]);
  });

  it("refuses unknown identifiers, wrong passwords and users without a password alike", async () => {
    await addUser(a, { username: "invited", status: "INVITED", passwordHash: null });
    expect(await codeOf(inA(() => login({ identifier: "nobody", password: PASSWORD }, meta)))).toBe("UNAUTHENTICATED");
    expect(await codeOf(inA(() => login({ identifier: "anju", password: "wrong" }, meta)))).toBe("UNAUTHENTICATED");
    expect(await codeOf(inA(() => login({ identifier: "invited", password: PASSWORD }, meta)))).toBe("UNAUTHENTICATED");
    expect(await inA(() => db().session.count())).toBe(0);
  });

  it("tells a disabled user so only after the right password", async () => {
    await addUser(a, { username: "gone", status: "DISABLED" });
    expect(await codeOf(inA(() => login({ identifier: "gone", password: "wrong" }, meta)))).toBe("UNAUTHENTICATED");
    expect(await codeOf(inA(() => login({ identifier: "gone", password: PASSWORD }, meta)))).toBe("FORBIDDEN");
  });

  it("rehashes a v1 bcrypt password to argon2id", async () => {
    const v1 = await bcrypt.hash(PASSWORD, 4);
    const id = await addUser(a, { username: "legacy", passwordHash: v1 });
    await inA(() => login({ identifier: "legacy", password: PASSWORD }, meta));
    const { passwordHash: stored } = await inA(() => db().user.findUniqueOrThrow({ where: { id } }));
    expect(stored).toMatch(/^\$argon2id\$/);
    await inA(() => login({ identifier: "legacy", password: PASSWORD }, meta));
  });

  it("is per school: the same phone in another school is another account", async () => {
    await addUser(b, { phone: "+9779812345678", passwordHash: await hashPassword("Gandaki#1") });
    expect(await codeOf(runWithSchool(b, () => login({ identifier: "9812345678", password: PASSWORD }, meta)))).toBe("UNAUTHENTICATED");
    expect(await codeOf(runWithSchool(b, () => login({ identifier: "9812345678", password: "Gandaki#1" }, meta)))).toBe("OK");
  });
});

describe("lockout and rate limits (design §4.2)", () => {
  it(`locks the account for 15 minutes after ${LOCKOUT_AFTER} wrong passwords, from any address`, async () => {
    const now = new Date("2026-12-20T06:00:00Z");
    for (let i = 0; i < LOCKOUT_AFTER - 1; i++) {
      const ip = `198.51.100.${i + 1}`;
      expect(await codeOf(inA(() => login({ identifier: "anju", password: "wrong" }, { ...meta, ip }, now)))).toBe("UNAUTHENTICATED");
    }
    expect(await codeOf(inA(() => login({ identifier: "anju", password: "wrong" }, { ...meta, ip: "198.51.100.99" }, now)))).toBe("LOCKED");
    // Even the right password waits.
    expect(await codeOf(inA(() => login({ identifier: "anju", password: PASSWORD }, meta, now)))).toBe("LOCKED");
    expect(await inA(() => db().activityLog.count({ where: { action: "auth.lockout" } }))).toBe(1);

    const later = new Date(now.getTime() + 16 * 60_000);
    expect(await codeOf(inA(() => login({ identifier: "anju", password: PASSWORD }, meta, later)))).toBe("OK");
  });

  it(`rate-limits ${RATE_LIMIT} failures per identifier and address in 15 minutes`, async () => {
    const now = new Date("2026-12-20T06:00:00Z");
    for (let i = 0; i < RATE_LIMIT; i++) {
      await codeOf(inA(() => login({ identifier: "nobody", password: "x" }, meta, now)));
    }
    expect(await codeOf(inA(() => login({ identifier: "nobody", password: "x" }, meta, now)))).toBe("RATE_LIMITED");
    // Another address, or another identifier, is not affected.
    expect(await codeOf(inA(() => login({ identifier: "nobody", password: "x" }, { ...meta, ip: "198.51.100.1" }, now)))).toBe("UNAUTHENTICATED");
    expect(await codeOf(inA(() => login({ identifier: "anju", password: PASSWORD }, meta, now)))).toBe("OK");
    const later = new Date(now.getTime() + 16 * 60_000);
    expect(await codeOf(inA(() => login({ identifier: "nobody", password: "x" }, meta, later)))).toBe("UNAUTHENTICATED");
  });
});

describe("sessions", () => {
  it("resolves a live session and slides its idle deadline", async () => {
    const t0 = new Date("2026-12-20T06:00:00Z");
    const { token } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta, t0));
    const t1 = new Date(t0.getTime() + HOUR);
    const session = await inA(() => resolveSession(token, t1));
    expect(session?.user.id).toBe(userA);
    const row = await inA(() => db().session.findFirstOrThrow());
    expect(row.idleExpiresAt.getTime()).toBe(t1.getTime() + 2 * HOUR);
  });

  it("ends after the idle timeout and after the absolute expiry", async () => {
    const t0 = new Date("2026-12-20T06:00:00Z");
    const { token } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta, t0));
    expect(await inA(() => resolveSession(token, new Date(t0.getTime() + 2 * HOUR + 1)))).toBeNull();

    const { token: busy } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta, t0));
    for (let h = 1; h <= 11; h++) expect(await inA(() => resolveSession(busy, new Date(t0.getTime() + h * HOUR)))).not.toBeNull();
    expect(await inA(() => resolveSession(busy, new Date(t0.getTime() + 12 * HOUR)))).toBeNull();
  });

  it("is valid only in the school it was created for", async () => {
    const { token } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta));
    expect(await runWithSchool(b, () => resolveSession(token))).toBeNull();
    expect(await inA(() => resolveSession(token))).not.toBeNull();
  });

  it("ends when the user is disabled", async () => {
    const { token } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta));
    await inA(() => db().user.update({ where: { id: userA }, data: { status: "DISABLED" } }));
    expect(await inA(() => resolveSession(token))).toBeNull();
  });

  it("signs out: the session is revoked and logged; signing out twice is fine", async () => {
    const { token } = await inA(() => login({ identifier: "anju", password: PASSWORD }, meta));
    await inA(() => logout(token, meta));
    expect(await inA(() => resolveSession(token))).toBeNull();
    await inA(() => logout(token, meta));
    await inA(() => logout(null, meta));
    expect(await inA(() => db().activityLog.count({ where: { action: "auth.logout" } }))).toBe(1);
  });

  it("rejects garbage tokens", async () => {
    expect(await inA(() => resolveSession("x".repeat(43)))).toBeNull();
    expect(await inA(() => resolveSession(null))).toBeNull();
  });
});

describe("purge", () => {
  it("drops login attempts after 180 days and sessions ended over 30 days ago", async () => {
    const old = new Date("2026-01-01T00:00:00Z");
    await inA(() => login({ identifier: "anju", password: PASSWORD }, meta, old));
    await inA(() => login({ identifier: "anju", password: PASSWORD }, meta));
    const now = new Date("2026-12-20T00:00:00Z");
    const removed = await runAsPlatform(() => purgeAuthHistory(now));
    expect(removed).toEqual({ loginAttempts: 1, sessions: 1 });
    expect(await inA(() => db().session.count())).toBe(1);
  });
});
