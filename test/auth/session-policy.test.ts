import { beforeAll, describe, expect, it } from "vitest";
import { resetEnvCache } from "@/lib/server/core/env";
import { clearedSessionCookie, sessionCookie, sessionCookieName, sessionTokenFrom } from "@/lib/server/auth/session-cookie";
import { isSessionLive, newSessionClock, sessionLifetime, slideIdle } from "@/lib/server/auth/session-policy";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = new Date("2026-12-20T06:00:00Z");

describe("session lifetimes (design §4.3)", () => {
  it.each([
    ["WEB", false, 12 * HOUR, 2 * HOUR, false],
    ["WEB", true, 30 * DAY, 7 * DAY, true],
    ["PWA", false, 60 * DAY, 14 * DAY, true],
    ["PWA", true, 60 * DAY, 14 * DAY, true],
  ] as const)("%s remember=%s", (client, remember, absoluteMs, idleMs, persistent) => {
    expect(sessionLifetime(client, remember)).toEqual({ absoluteMs, idleMs, persistent });
  });

  it("slides the idle deadline but never past the absolute expiry", () => {
    const lifetime = sessionLifetime("WEB", false);
    const clock = newSessionClock(lifetime, now);
    expect(clock.idleExpiresAt.getTime() - now.getTime()).toBe(2 * HOUR);
    const late = new Date(now.getTime() + 11 * HOUR);
    expect(slideIdle(lifetime, clock.expiresAt, late)).toEqual(clock.expiresAt);
  });

  it("is live only before both deadlines and while not revoked", () => {
    const clock = newSessionClock(sessionLifetime("WEB", false), now);
    expect(isSessionLive({ ...clock, revokedAt: null }, now)).toBe(true);
    expect(isSessionLive({ ...clock, revokedAt: now }, now)).toBe(false);
    expect(isSessionLive({ ...clock, revokedAt: null }, new Date(now.getTime() + 2 * HOUR))).toBe(false);
  });
});

describe("session cookie", () => {
  const token = "a".repeat(43);

  it("is host-only, HttpOnly, Secure and __Host- prefixed over https", () => {
    const cookie = sessionCookie(token, new Date(now.getTime() + DAY), now);
    expect(cookie).toBe(`__Host-sk_session=${token}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=86400`);
    expect(cookie).not.toMatch(/Domain=/i);
  });

  it("is a browser-session cookie without an expiry, and clears with Max-Age=0", () => {
    expect(sessionCookie(token, null)).not.toContain("Max-Age");
    expect(clearedSessionCookie()).toMatch(/^__Host-sk_session=; .*Max-Age=0$/);
  });

  it("drops the prefix and Secure on plain http (local)", () => {
    process.env.APP_PROTOCOL = "http";
    resetEnvCache();
    try {
      expect(sessionCookieName()).toBe("sk_session");
      expect(sessionCookie(token, null)).not.toContain("Secure");
    } finally {
      useTestEnv();
    }
  });

  it("reads only a well-formed token of its own name", () => {
    expect(sessionTokenFrom(`sk_locale=ne; __Host-sk_session=${token}`)).toBe(token);
    expect(sessionTokenFrom(`__Host-sk_session=short`)).toBeNull();
    expect(sessionTokenFrom(`sk_session=${token}`)).toBeNull();
    expect(sessionTokenFrom(null)).toBeNull();
  });
});
