import { z } from "zod";

/** Session lifetimes (design §4.3). */
export const SESSION_CLIENTS = ["WEB", "PWA"] as const;
export type SessionClient = (typeof SESSION_CLIENTS)[number];

export const PASSWORD_MAX_LENGTH = 256;
const IDENTIFIER_MAX_LENGTH = 254;

/** The sign-in form. `installed` is true when the page runs as the installed app (PWA session). */
export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(IDENTIFIER_MAX_LENGTH),
    password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
    remember: z.boolean().default(false),
    installed: z.boolean().default(false),
  })
  .strict();

export type LoginInput = z.input<typeof loginSchema>;

export type LoginIdentifier =
  | { kind: "phone"; value: string }
  | { kind: "email"; value: string }
  | { kind: "username"; value: string };

const NEPAL_MOBILE = /^(?:\+?977[-\s]?)?(9\d{9})$/;

/**
 * What the person typed → the column it matches. A Nepali mobile number in any common form becomes
 * E.164 (`+9779812345678`); anything with `@` is an email; the rest is a username. Email and
 * username are lower-cased: both are unique per school regardless of case.
 */
export const parseIdentifier = (raw: string): LoginIdentifier => {
  const value = raw.trim();
  const phone = NEPAL_MOBILE.exec(value.replace(/[\s-]/g, ""));
  if (phone) return { kind: "phone", value: `+977${phone[1]}` };
  if (value.includes("@")) return { kind: "email", value: value.toLowerCase() };
  return { kind: "username", value: value.toLowerCase() };
};

/** What the browser learns about the signed-in user. */
export interface SessionUser {
  id: string;
  kind: "STAFF" | "STUDENT" | "GUARDIAN" | "EXTERNAL";
  nameEn: string;
  nameNe: string | null;
  mustChangePassword: boolean;
}

export interface LoginResult {
  user: SessionUser;
}

/** `details.reason` on a FORBIDDEN login answer. */
export const ACCOUNT_DISABLED = "account_disabled";

export const LOGIN_PATH = "/login";
export const HOME_PATH = "/";

/** A `?next=` target limited to this site's own paths; anything else goes home. */
export const safeNextPath = (next: string | null | undefined): string => {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return HOME_PATH;
  if (next === LOGIN_PATH || next.startsWith(`${LOGIN_PATH}?`)) return HOME_PATH;
  return next;
};
