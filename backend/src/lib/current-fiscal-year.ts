/**
 * Resolves the school's current FiscalYear id from within an active tenant
 * context (see tenant-context.ts). `db` may be the plain tenant-scoped
 * prisma client or a `$transaction` callback's tx — either way the
 * tenant-scoping extension filters `fiscalYear.findFirst` to the calling
 * school automatically, the same way every other tenant-scoped read/write
 * in this codebase works (see fiscal-year.repo.ts#findCurrent).
 *
 * Throws loudly rather than letting a caller stamp fiscalYearId: null — a
 * school with no current fiscal year set is a platform-admin
 * misconfiguration (see FiscalYear.setCurrent) that must be fixed before
 * accounting writes are recorded, not something to silently paper over.
 *
 * The thrown error carries `statusCode: 409` so every feature controller's
 * generic `handleError`/`sendError` (which duck-types `error.statusCode`)
 * reports this as a clean, actionable 409 instead of falling through to a
 * bare 500 — this function is called unconditionally from many accounting
 * write paths (admissions, receipts, promotions, voids), so an uncaught
 * plain Error here previously surfaced as an opaque 500 on all of them.
 */
export async function resolveCurrentFiscalYearId(db: any): Promise<string> {
  const current = await db.fiscalYear.findFirst({
    where: { isCurrent: true },
    select: { id: true },
  });

  if (!current) {
    const error = new Error(
      "No current fiscal year is set for this school. A platform admin must set one (FiscalYear.setCurrent) before this can be recorded.",
    ) as Error & { statusCode?: number };
    error.statusCode = 409;
    throw error;
  }

  return current.id;
}

/**
 * Same lookup as resolveCurrentFiscalYearId, but for callers where a missing
 * current fiscal year should NOT block the action — e.g. fee-rule setup,
 * which a school configures before any money moves and often before a
 * platform admin has set a current fiscal year at all. Returns null instead
 * of throwing; the field stays nullable for exactly this reason (see
 * AccountingFeeRule.fiscalYearId in schema.prisma).
 */
export async function tryResolveCurrentFiscalYearId(db: any): Promise<string | null> {
  const current = await db.fiscalYear.findFirst({
    where: { isCurrent: true },
    select: { id: true },
  });
  return current?.id ?? null;
}
