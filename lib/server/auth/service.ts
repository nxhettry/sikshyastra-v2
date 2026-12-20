import "server-only";
import { randomBytes } from "node:crypto";
import { logActivity } from "@/lib/server/core/activity";
import { sha256 } from "@/lib/server/core/crypto";
import { db } from "@/lib/server/core/db";
import { AppError, locked, rateLimited } from "@/lib/server/core/errors";
import type { RequestMeta } from "@/lib/server/core/request";
import { ACCOUNT_DISABLED, type LoginInput, loginSchema, parseIdentifier, type SessionClient, type SessionUser } from "@/lib/shared/auth";
import { burnPasswordCheck, hashPassword, verifyPassword } from "./password";
import * as repo from "./repo";
import { isSessionLive, newSessionClock, sessionLifetime, slideIdle, TOUCH_INTERVAL_MS } from "./session-policy";

/** Design §4.2: 10 attempts / 15 min per identifier + IP; 10 wrong passwords lock the account for 15 min. */
export const RATE_WINDOW_MS = 15 * 60_000;
export const RATE_LIMIT = 10;
export const LOCKOUT_AFTER = 10;
export const LOCKOUT_MS = 15 * 60_000;

/** `login_attempts.ip` is required; requests without a usable client address share this one. */
const UNKNOWN_IP = "0.0.0.0";

const invalidCredentials = () => new AppError("UNAUTHENTICATED", "The sign-in details are incorrect");
const accountDisabled = () =>
  new AppError("FORBIDDEN", "This account has been disabled. Contact your school office.", { details: { reason: ACCOUNT_DISABLED } });

const secondsUntil = (at: Date, now: Date) => Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 1000));

export interface LoginOutcome {
  token: string;
  /** null: a browser-session cookie. */
  cookieExpiresAt: Date | null;
  user: SessionUser;
}

const toSessionUser = (u: Pick<repo.LoginUser, "id" | "kind" | "nameEn" | "nameNe" | "mustChangePassword">): SessionUser => ({
  id: u.id,
  kind: u.kind,
  nameEn: u.nameEn,
  nameNe: u.nameNe,
  mustChangePassword: u.mustChangePassword,
});

/** Runs inside the school's tenant context. */
export const login = async (input: LoginInput, meta: RequestMeta, now = new Date()): Promise<LoginOutcome> => {
  const { identifier: rawIdentifier, password, remember, installed } = loginSchema.parse(input);
  const identifier = parseIdentifier(rawIdentifier);
  const identifierHash = sha256(identifier.value);
  const ip = meta.ip ?? UNKNOWN_IP;
  const fail = (userId: string | null, reason: string) =>
    repo.recordAttempt(db(), { identifierHash, userId, ip, success: false, reason, createdAt: now });

  const failures = await repo.recentFailures(identifierHash, ip, new Date(now.getTime() - RATE_WINDOW_MS));
  const oldest = failures[0];
  if (oldest && failures.length >= RATE_LIMIT) {
    throw rateLimited(secondsUntil(new Date(oldest.createdAt.getTime() + RATE_WINDOW_MS), now));
  }

  const user = await repo.findLoginUser(identifier);
  if (!user?.passwordHash) {
    await burnPasswordCheck(password);
    await fail(user?.id ?? null, user ? "no_password" : "unknown_identifier");
    throw invalidCredentials();
  }

  if (user.lockedUntil && user.lockedUntil > now) {
    await fail(user.id, "locked");
    throw locked(secondsUntil(user.lockedUntil, now));
  }

  const check = await verifyPassword(user.passwordHash, password);
  if (!check.ok) {
    await fail(user.id, "bad_password");
    const { failedLogins } = await repo.countFailure(user.id);
    if (failedLogins >= LOCKOUT_AFTER) {
      const until = new Date(now.getTime() + LOCKOUT_MS);
      await repo.lockUser(user.id, until);
      await logActivity(db(), {
        action: "auth.lockout",
        actor: { kind: "system" },
        entity: "user",
        entityId: user.id,
        after: { lockedUntil: until },
        meta,
      });
      throw locked(LOCKOUT_MS / 1000);
    }
    throw invalidCredentials();
  }

  if (user.status === "DISABLED") {
    await fail(user.id, "disabled");
    throw accountDisabled();
  }
  if (user.status !== "ACTIVE") {
    await fail(user.id, `status_${user.status.toLowerCase()}`);
    throw invalidCredentials();
  }

  const client: SessionClient = installed ? "PWA" : "WEB";
  const lifetime = sessionLifetime(client, remember);
  const clock = newSessionClock(lifetime, now);
  const token = randomBytes(32).toString("base64url");
  const newHash = check.needsRehash ? await hashPassword(password) : null;

  await db().$transaction(async (tx) => {
    await repo.markSignedIn(tx, user.id, now, newHash);
    const session = await repo.createSession(tx, {
      userId: user.id,
      tokenHash: sha256(token),
      client,
      remember: client === "WEB" && remember,
      ...clock,
      ip: meta.ip,
      userAgent: meta.userAgent,
      createdAt: now,
    });
    await repo.recordAttempt(tx, { identifierHash, userId: user.id, ip, success: true, reason: null, createdAt: now });
    await logActivity(tx, {
      action: "auth.login",
      actor: { kind: "user", userId: user.id },
      entity: "session",
      entityId: session.id,
      after: { client, remember, passwordRehashed: newHash !== null },
      meta,
    });
  });

  return { token, cookieExpiresAt: lifetime.persistent ? clock.expiresAt : null, user: toSessionUser(user) };
};

export interface AuthSession {
  sessionId: string;
  client: SessionClient;
  supportSessionId: string | null;
  user: SessionUser;
}

/**
 * The live session for a cookie token in the current school, or null. Each call re-checks the user
 * is still ACTIVE (design §4.3) and slides the idle deadline.
 */
export const resolveSession = async (token: string | null, now = new Date()): Promise<AuthSession | null> => {
  if (!token) return null;
  const session = await repo.findSessionByTokenHash(sha256(token));
  if (!session || !isSessionLive(session, now) || session.user.status !== "ACTIVE") return null;

  const client = session.client as SessionClient;
  if (now.getTime() - session.lastSeenAt.getTime() >= TOUCH_INTERVAL_MS) {
    await repo.touchSession(session.id, now, slideIdle(sessionLifetime(client, session.remember), session.expiresAt, now));
  }
  return {
    sessionId: session.id,
    client,
    supportSessionId: session.supportSessionId,
    user: toSessionUser(session.user),
  };
};

/** Ends the cookie's session if it is still live. Signing out twice is not an error. */
export const logout = async (token: string | null, meta: RequestMeta, now = new Date()): Promise<void> => {
  const session = await resolveSession(token, now);
  if (!session) return;
  await db().$transaction(async (tx) => {
    await repo.revokeSession(tx, session.sessionId, now);
    await logActivity(tx, {
      action: "auth.logout",
      actor: { kind: "user", userId: session.user.id },
      entity: "session",
      entityId: session.sessionId,
      meta,
    });
  });
};
