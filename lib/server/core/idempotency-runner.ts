import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { db, type Tx } from "./db";
import { AppError, conflict } from "./errors";
import { IDEMPOTENCY_TTL_MS, requestHash } from "./idempotency";
import { currentSchoolId } from "./tenant";

export interface IdempotentResult<T> {
  status: number;
  body: T;
}

export interface IdempotentRequest {
  userId: string;
  key: string;
  method: string;
  route: string;
  body: unknown;
}

/**
 * Runs `work` at most once per (school, user, key) for 24 h. The key row, the work and the stored
 * response share one transaction: a concurrent duplicate waits on the uncommitted key row and then
 * replays; if the work throws, everything rolls back and a retry runs again. `work` must write
 * only through the `tx` it is given. Same key, different request → IDEMPOTENCY_MISMATCH.
 */
export const idempotent = async <T>(
  request: IdempotentRequest,
  work: (tx: Tx) => Promise<IdempotentResult<T>>,
  { timeoutMs = 15_000 }: { timeoutMs?: number } = {},
): Promise<IdempotentResult<T> & { replayed: boolean }> => {
  const schoolId = currentSchoolId();
  const hash = requestHash(request.method, request.route, request.body);
  const { userId, key, route } = request;

  return db().$transaction(
    async (tx) => {
      const now = new Date();
      await tx.idempotencyKey.deleteMany({ where: { userId, key, expiresAt: { lte: now } } });

      // Raw SQL is not tenant-scoped by the extension, so school_id is explicit here.
      const inserted = await tx.$executeRaw`
        INSERT INTO "idempotency_keys" ("school_id", "user_id", "key", "route", "request_hash", "expires_at")
        VALUES (${schoolId}::uuid, ${userId}::uuid, ${key}, ${route}, ${hash},
                ${new Date(now.getTime() + IDEMPOTENCY_TTL_MS)})
        ON CONFLICT ("school_id", "user_id", "key") DO NOTHING`;

      if (inserted === 0) {
        const existing = await tx.idempotencyKey.findUniqueOrThrow({
          where: { schoolId_userId_key: { schoolId, userId, key } },
        });
        if (!Buffer.from(existing.requestHash).equals(hash) || existing.route !== route) {
          throw new AppError("IDEMPOTENCY_MISMATCH", "This Idempotency-Key was already used for a different request");
        }
        if (existing.responseStatus === null) throw conflict("The same request is still being processed");
        return { status: existing.responseStatus, body: existing.responseBody as T, replayed: true };
      }

      const result = await work(tx);
      await tx.idempotencyKey.update({
        where: { schoolId_userId_key: { schoolId, userId, key } },
        data: {
          responseStatus: result.status,
          responseBody: result.body == null ? Prisma.JsonNull : (result.body as Prisma.InputJsonValue),
        },
      });
      return { ...result, replayed: false };
    },
    { timeout: timeoutMs, maxWait: 5_000 },
  );
};

/** Replays are marked so clients and logs can tell. */
export const idempotentResponse = <T>({ status, body, replayed }: IdempotentResult<T> & { replayed: boolean }): Response => {
  const res = Response.json(body, { status });
  if (replayed) res.headers.set("idempotent-replayed", "true");
  return res;
};

/** Housekeeping for the scheduler; runs as platform across all schools. */
export const purgeExpiredIdempotencyKeys = async (now = new Date()): Promise<number> =>
  (await db().idempotencyKey.deleteMany({ where: { expiresAt: { lte: now } } })).count;
