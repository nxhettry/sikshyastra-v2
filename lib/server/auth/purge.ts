import "server-only";
import { db } from "@/lib/server/core/db";

const DAY_MS = 24 * 60 * 60_000;
/** design 03-identity: login attempts feed the login history report for 180 days. */
export const LOGIN_ATTEMPT_RETENTION_DAYS = 180;
/** Ended sessions stay visible in the account's session history for a while. */
export const ENDED_SESSION_RETENTION_DAYS = 30;

/** Platform-wide; run as the platform. */
export const purgeAuthHistory = async (now = new Date()) => {
  const attemptsBefore = new Date(now.getTime() - LOGIN_ATTEMPT_RETENTION_DAYS * DAY_MS);
  const sessionsBefore = new Date(now.getTime() - ENDED_SESSION_RETENTION_DAYS * DAY_MS);
  const [attempts, sessions] = await Promise.all([
    db().loginAttempt.deleteMany({ where: { createdAt: { lt: attemptsBefore } } }),
    db().session.deleteMany({
      where: { OR: [{ expiresAt: { lt: sessionsBefore } }, { revokedAt: { lt: sessionsBefore } }, { idleExpiresAt: { lt: sessionsBefore } }] },
    }),
  ]);
  return { loginAttempts: attempts.count, sessions: sessions.count };
};
