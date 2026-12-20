import "server-only";
import { env } from "@/lib/server/core/env";

/**
 * The session cookie is host-only (no Domain), so a session lives on the one school host it was
 * created for. Over https the `__Host-` prefix makes the browser enforce that, plus Secure and Path=/.
 */
export const sessionCookieName = (): string => (env().APP_PROTOCOL === "https" ? "__Host-sk_session" : "sk_session");

const attributes = (): string[] => {
  const parts = ["Path=/", "HttpOnly", "SameSite=Lax"];
  if (env().APP_PROTOCOL === "https") parts.push("Secure");
  return parts;
};

/** `expiresAt` null → cookie ends with the browser session. */
export const sessionCookie = (token: string, expiresAt: Date | null, now = new Date()): string => {
  const parts = [`${sessionCookieName()}=${token}`, ...attributes()];
  if (expiresAt) parts.push(`Max-Age=${Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000))}`);
  return parts.join("; ");
};

export const clearedSessionCookie = (): string => [`${sessionCookieName()}=`, ...attributes(), "Max-Age=0"].join("; ");

const COOKIE_PAIR = /(?:^|;\s*)([^=;\s]+)=([^;]*)/g;

/** The session token from a Cookie header; tokens are base64url, anything else is ignored. */
export const sessionTokenFrom = (cookieHeader: string | null): string | null => {
  if (!cookieHeader) return null;
  const name = sessionCookieName();
  for (const [, key, value] of cookieHeader.matchAll(COOKIE_PAIR)) {
    if (key === name) return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  }
  return null;
};
