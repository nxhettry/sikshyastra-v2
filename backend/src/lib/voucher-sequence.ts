import { randomUUID } from "crypto";

type RawQueryable = {
  $queryRawUnsafe: <T = unknown>(sql: string, ...params: unknown[]) => Promise<T>;
};

// Voucher numbers are keyed off the school's actual current FiscalYear title
// (e.g. "2083-2084"), not a calendar-date guess — see FiscalYear in
// schema.prisma. A school with no current fiscal year set is a
// misconfiguration a platform admin must fix, not something to silently
// paper over with a wrong year in every voucher number from here on.
async function resolveFiscalYearLabel(db: RawQueryable, schoolId: string): Promise<string> {
  const rows = await db.$queryRawUnsafe<Array<{ title: string }>>(
    `SELECT "title" FROM "FiscalYear" WHERE "schoolId" = $1 AND "isCurrent" = true LIMIT 1`,
    schoolId,
  );

  if (rows.length === 0) {
    throw new Error(
      `No current fiscal year is set for school ${schoolId}. A platform admin must set one before vouchers can be numbered.`,
    );
  }

  return rows[0].title;
}

/**
 * Atomically allocates the next voucher number for (schoolId, voucherType),
 * formatted "{voucherType}-{bsYear}-{seq}" (e.g. "JV-2083-0007").
 *
 * Shared by accounting.service.ts (admission/collection JVs) and
 * general-ledger.service.ts (manual JVs, payVendor, purchase bills, ...) —
 * both write into the same JournalEntry table under this exact numbering
 * scheme, so a single shared counter is required: two independent
 * read-last-then-increment implementations could otherwise compute the same
 * "next" number for the same prefix, either against each other or under
 * concurrent calls within one feature. The old per-feature approach did
 * exactly that (`SELECT ... ORDER BY voucherNumber DESC LIMIT 1` then +1);
 * the unique constraint on JournalEntry.voucherNumber caught the collision
 * as a write failure, but never prevented it.
 *
 * Raw SQL bypasses the tenant-scoping Prisma extension (see rbac.repo.ts),
 * so schoolId is filtered by hand. `db` may be the plain client or a
 * transaction client — either way $queryRawUnsafe participates correctly in
 * whatever transaction the caller is in, so the allocation only "sticks" if
 * the surrounding JournalEntry write commits too.
 */
export async function nextVoucherNumber(
  db: RawQueryable,
  schoolId: string,
  voucherType: string,
): Promise<string> {
  const fiscalYearLabel = await resolveFiscalYearLabel(db, schoolId);
  const prefix = `${voucherType}-${fiscalYearLabel}`;

  // Fast path: the counter row already exists — one atomic increment, no
  // scan over JournalEntry.
  const updated = await db.$queryRawUnsafe<Array<{ lastNumber: number }>>(
    `UPDATE "VoucherSequence"
        SET "lastNumber" = "lastNumber" + 1, "updatedAt" = now()
      WHERE "schoolId" = $1 AND "prefix" = $2
      RETURNING "lastNumber"`,
    schoolId,
    prefix,
  );
  if (updated.length > 0) {
    return `${prefix}-${String(updated[0].lastNumber).padStart(4, "0")}`;
  }

  // Slow path — first-ever call for this prefix: seed the counter from
  // whatever's already in JournalEntry (so historical rows written before
  // this table existed are never collided with), then let ON CONFLICT
  // resolve the race if two calls hit this path at the same instant.
  const seeded = await db.$queryRawUnsafe<Array<{ lastNumber: number }>>(
    `INSERT INTO "VoucherSequence" ("id", "schoolId", "prefix", "lastNumber", "createdAt", "updatedAt")
     VALUES (
       $1, $2, $3,
       COALESCE(
         (SELECT MAX(CAST(SUBSTRING("voucherNumber" FROM '[^-]+$') AS INTEGER))
            FROM "JournalEntry"
           WHERE "schoolId" = $2 AND "voucherNumber" LIKE $3 || '-%'),
         0
       ) + 1,
       now(), now()
     )
     ON CONFLICT ("schoolId", "prefix") DO UPDATE
       SET "lastNumber" = "VoucherSequence"."lastNumber" + 1, "updatedAt" = now()
     RETURNING "lastNumber"`,
    randomUUID(),
    schoolId,
    prefix,
  );

  return `${prefix}-${String(seeded[0].lastNumber).padStart(4, "0")}`;
}
