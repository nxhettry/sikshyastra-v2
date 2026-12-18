import "server-only";

/**
 * The Postgres error behind a Prisma error, as the pg driver adapter reports it in
 * `meta.driverAdapterError.cause`. Model calls raise P2002 for unique violations, raw queries
 * P2010, and trigger `RAISE EXCEPTION`s P2039; this reads all of them the same way.
 */
export interface PgErrorInfo {
  /** SQLSTATE, e.g. `23505` (unique) or `P0001` (our triggers). */
  sqlState: string | null;
  constraint: string | null;
  /** `HINT` of a trigger's RAISE, e.g. `append_only`, `immutable`. */
  hint: string | null;
  message: string | null;
}

const str = (v: unknown) => (typeof v === "string" ? v : null);

export const pgErrorOf = (err: unknown): PgErrorInfo | null => {
  const cause = (err as { meta?: { driverAdapterError?: { cause?: Record<string, unknown> } } } | null)?.meta
    ?.driverAdapterError?.cause;
  if (!cause || typeof cause !== "object") return null;
  const constraint = cause.constraint as { index?: unknown } | undefined;
  return {
    sqlState: str(cause.originalCode) ?? str(cause.code),
    constraint: str(constraint?.index),
    hint: str(cause.hint),
    message: str(cause.originalMessage) ?? str(cause.message),
  };
};

/** A unique violation, optionally on one named index. */
export const isUniqueViolation = (err: unknown, index?: string): boolean => {
  const pg = pgErrorOf(err);
  const unique = (err as { code?: unknown } | null)?.code === "P2002" || pg?.sqlState === "23505";
  return unique && (!index || pg?.constraint === index);
};

export const isForeignKeyViolation = (err: unknown): boolean =>
  (err as { code?: unknown } | null)?.code === "P2003" || pgErrorOf(err)?.sqlState === "23503";

/** The hint of one of our guard triggers, when that is what refused the write. */
export const triggerHint = (err: unknown): string | null => {
  const pg = pgErrorOf(err);
  return pg?.sqlState === "P0001" ? pg.hint : null;
};
