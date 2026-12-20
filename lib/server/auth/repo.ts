import "server-only";
import { db, type Tx } from "@/lib/server/core/db";
import { currentSchoolId } from "@/lib/server/core/tenant";
import type { LoginIdentifier, SessionClient } from "@/lib/shared/auth";
import type { SessionClock } from "./session-policy";

type Bytes = Buffer<ArrayBuffer>;

/** Every query runs in the school's tenant context: a user or session of another school is invisible. */

const LOGIN_USER_SELECT = {
  id: true,
  kind: true,
  status: true,
  nameEn: true,
  nameNe: true,
  passwordHash: true,
  mustChangePassword: true,
  lockedUntil: true,
} as const;

export const findLoginUser = (identifier: LoginIdentifier) => {
  const where =
    identifier.kind === "phone"
      ? { phone: identifier.value }
      : identifier.kind === "email"
        ? { email: { equals: identifier.value, mode: "insensitive" as const } }
        : { username: { equals: identifier.value, mode: "insensitive" as const } };
  return db().user.findFirst({ where, select: LOGIN_USER_SELECT });
};

export type LoginUser = NonNullable<Awaited<ReturnType<typeof findLoginUser>>>;

export interface AttemptRecord {
  identifierHash: Bytes;
  userId: string | null;
  ip: string;
  success: boolean;
  reason: string | null;
  createdAt: Date;
}

export const recordAttempt = (client: Tx | ReturnType<typeof db>, attempt: AttemptRecord) =>
  client.loginAttempt.create({ data: { ...attempt, schoolId: currentSchoolId() } });

/** Failures for this identifier from this address since `since`, oldest first. */
export const recentFailures = (identifierHash: Bytes, ip: string, since: Date) =>
  db().loginAttempt.findMany({
    where: { identifierHash, ip, success: false, createdAt: { gte: since } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

/** Atomic, so two wrong passwords at once both count. */
export const countFailure = (userId: string) =>
  db().user.update({ where: { id: userId }, data: { failedLogins: { increment: 1 } }, select: { failedLogins: true } });

export const lockUser = (userId: string, until: Date) =>
  db().user.update({ where: { id: userId }, data: { lockedUntil: until, failedLogins: 0 } });

export const markSignedIn = (tx: Tx, userId: string, now: Date, newPasswordHash: string | null) =>
  tx.user.update({
    where: { id: userId },
    data: {
      failedLogins: 0,
      lockedUntil: null,
      lastLoginAt: now,
      ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
    },
  });

export interface NewSession extends SessionClock {
  userId: string;
  tokenHash: Bytes;
  client: SessionClient;
  remember: boolean;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export const createSession = (tx: Tx, session: NewSession) =>
  tx.session.create({ data: { ...session, lastSeenAt: session.createdAt, schoolId: currentSchoolId() }, select: { id: true } });

export const findSessionByTokenHash = (tokenHash: Bytes) =>
  db().session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      client: true,
      remember: true,
      expiresAt: true,
      idleExpiresAt: true,
      lastSeenAt: true,
      revokedAt: true,
      supportSessionId: true,
      user: { select: { id: true, kind: true, status: true, nameEn: true, nameNe: true, mustChangePassword: true } },
    },
  });

export const touchSession = (id: string, lastSeenAt: Date, idleExpiresAt: Date) =>
  db().session.updateMany({ where: { id, revokedAt: null }, data: { lastSeenAt, idleExpiresAt } });

export const revokeSession = (tx: Tx | ReturnType<typeof db>, id: string, now: Date) =>
  tx.session.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: now } });

/** Disabling a user, changing their roles or resetting their password calls this in the same transaction. */
export const revokeUserSessions = (tx: Tx, userId: string, now: Date) =>
  tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } });
