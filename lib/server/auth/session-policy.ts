import "server-only";
import type { SessionClient } from "@/lib/shared/auth";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface SessionLifetime {
  absoluteMs: number;
  idleMs: number;
  /** Cookie outlives the browser: false gives a browser-session cookie. */
  persistent: boolean;
}

/** Design §4.3. */
const LIFETIMES = {
  web: { absoluteMs: 12 * HOUR_MS, idleMs: 2 * HOUR_MS, persistent: false },
  webRemembered: { absoluteMs: 30 * DAY_MS, idleMs: 7 * DAY_MS, persistent: true },
  pwa: { absoluteMs: 60 * DAY_MS, idleMs: 14 * DAY_MS, persistent: true },
} satisfies Record<string, SessionLifetime>;

export const sessionLifetime = (client: SessionClient, remember: boolean): SessionLifetime =>
  client === "PWA" ? LIFETIMES.pwa : remember ? LIFETIMES.webRemembered : LIFETIMES.web;

/** `last_seen_at` is written at most this often, so busy pages do not write on every request. */
export const TOUCH_INTERVAL_MS = MINUTE_MS;

export interface SessionClock {
  expiresAt: Date;
  idleExpiresAt: Date;
}

export const newSessionClock = (lifetime: SessionLifetime, now: Date): SessionClock => {
  const expiresAt = new Date(now.getTime() + lifetime.absoluteMs);
  return { expiresAt, idleExpiresAt: new Date(Math.min(now.getTime() + lifetime.idleMs, expiresAt.getTime())) };
};

/** The idle deadline after activity at `now`; never past the absolute expiry. */
export const slideIdle = (lifetime: SessionLifetime, expiresAt: Date, now: Date): Date =>
  new Date(Math.min(now.getTime() + lifetime.idleMs, expiresAt.getTime()));

export const isSessionLive = (s: SessionClock & { revokedAt: Date | null }, now: Date): boolean =>
  s.revokedAt === null && s.expiresAt > now && s.idleExpiresAt > now;
