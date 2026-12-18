import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import type { Db, Tx } from "./db";
import type { RequestMeta } from "./request";
import { currentSchoolId } from "./tenant";

/** Who acted. A platform user acts in a school only inside a support session. */
export type ActivityActor =
  | { kind: "user"; userId: string }
  | { kind: "support"; platformUserId: string; supportSessionId: string }
  | { kind: "system" };

export interface ActivityEntry {
  /** `module.verb`, e.g. `fees.receipt.void`. */
  action: string;
  actor: ActivityActor;
  entity?: string;
  entityId?: string | number | bigint;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  reason?: string;
  meta?: Pick<RequestMeta, "ip" | "requestId">;
}

/** Never copied into the log, whatever the caller passes. */
const SECRET_FIELDS = new Set(["passwordHash", "totpSecretEnc", "tokenHash", "codeHash", "secretEnc"]);

const scrub = (value: Record<string, unknown> | null | undefined) => {
  if (!value) return Prisma.DbNull;
  const out: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(value)) {
    if (SECRET_FIELDS.has(key)) continue;
    out[key] = typeof field === "bigint" ? field.toString() : field;
  }
  return JSON.parse(JSON.stringify(out)) as Prisma.InputJsonObject;
};

const actorColumns = (actor: ActivityActor) => {
  switch (actor.kind) {
    case "user":
      return { actorUserId: actor.userId };
    case "support":
      return { actorPlatformUserId: actor.platformUserId, supportSessionId: actor.supportSessionId };
    case "system":
      return {};
  }
};

/**
 * Appends one row to the school's activity log. Pass the transaction that makes the change so the
 * entry commits or rolls back with it.
 */
export const logActivity = async (client: Tx | Db, entry: ActivityEntry): Promise<void> => {
  await client.activityLog.create({
    data: {
      schoolId: currentSchoolId(),
      action: entry.action,
      ...actorColumns(entry.actor),
      entity: entry.entity ?? null,
      entityId: entry.entityId === undefined ? null : String(entry.entityId),
      before: scrub(entry.before),
      after: scrub(entry.after),
      reason: entry.reason ?? null,
      ip: entry.meta?.ip ?? null,
      requestId: entry.meta?.requestId ?? null,
    },
  });
};

const same = (a: unknown, b: unknown): boolean => {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Prisma.Decimal.isDecimal(a) && Prisma.Decimal.isDecimal(b)) return a.equals(b);
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return a === b;
};

/** Only the fields that changed, so an edit's log row shows what moved and nothing else. */
export const changedFields = <T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
): { before: Partial<T>; after: Partial<T> } | null => {
  const was: Partial<T> = {};
  const now: Partial<T> = {};
  for (const key of Object.keys(after) as (keyof T)[]) {
    if (after[key] === undefined || same(before[key], after[key])) continue;
    was[key] = before[key];
    now[key] = after[key];
  }
  return Object.keys(now).length ? { before: was, after: now } : null;
};
