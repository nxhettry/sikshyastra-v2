import "server-only";
import { type NumberTokenValues, resolveNumberTemplate } from "@/lib/shared/number-format";
import type { Tx } from "./db";
import { currentSchoolId } from "./tenant";

/**
 * Next value of the school's counter `key`, starting at 1. The upsert row-locks the counter until
 * the caller's transaction ends: concurrent callers queue, and a rollback hands the number back, so
 * committed numbers have no gaps and no duplicates. Keep the transaction short after calling.
 */
export const nextSequence = async (tx: Tx, key: string): Promise<number> => {
  const schoolId = currentSchoolId();
  const [row] = await tx.$queryRaw<{ last_number: number }[]>`
    INSERT INTO "number_sequences" ("school_id", "key", "last_number", "updated_at")
    VALUES (${schoolId}::uuid, ${key}, 1, now())
    ON CONFLICT ("school_id", "key")
    DO UPDATE SET "last_number" = "number_sequences"."last_number" + 1, "updated_at" = now()
    RETURNING "last_number"`;
  if (!row) throw new Error(`Sequence ${key} returned no row`);
  return row.last_number;
};

/** Formatted next number for a template, e.g. `RCT-{FY}-{SEQ:5}` → `RCT-2083/84-00042`. */
export const nextNumber = async (tx: Tx, template: string, values: NumberTokenValues): Promise<string> => {
  const resolved = resolveNumberTemplate(template, values);
  return resolved.format(await nextSequence(tx, resolved.key));
};
