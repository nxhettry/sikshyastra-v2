import { randomUUID } from "crypto";

type RawQueryable = {
  $queryRawUnsafe: <T = unknown>(sql: string, ...params: unknown[]) => Promise<T>;
};

export interface SymbolTemplateContext {
  academicYear: string; // BS year label, e.g. "2082" or "2082-2083"
  examTypeCode: string; // {TYPE} — e.g. "ANN", "CT"
  classCode: string; // {CLASS}
  sectionCode: string; // {SEC} — "" when the class has no section
  // Per-student admission BS year, e.g. "2081" — the {ADM}/{ADMYY} tokens.
  // Optional for backward compatibility: when absent, falls back to
  // academicYear so old "{AY}-..." templates keep working unchanged.
  admissionYear?: string;
}

const resolveNonSeqTokens = (template: string, ctx: SymbolTemplateContext): string => {
  const adm = ctx.admissionYear || ctx.academicYear;
  return template
    .replace(/\{AY\}/g, ctx.academicYear)
    .replace(/\{YY\}/g, ctx.academicYear.slice(-2))
    .replace(/\{ADM\}/g, adm)
    .replace(/\{ADMYY\}/g, adm.slice(-2))
    .replace(/\{TYPE\}/g, ctx.examTypeCode)
    .replace(/\{CLASS\}/g, ctx.classCode)
    .replace(/\{SEC\}/g, ctx.sectionCode);
};

/**
 * Atomically allocates the next symbol number for
 * (schoolId, resolved-template-minus-serial), formatted per the school's
 * ExamSymbolScheme template (default "{ADM}-{CLASS}-{SEQ:4}",
 * e.g. "2081-GM2-0012"). Mirrors voucher-sequence.ts's exact atomic
 * allocation shape: a fast-path UPDATE...RETURNING for an existing
 * counter row, and a slow-path INSERT...ON CONFLICT that seeds from the
 * real SymbolNumber table on the very first call for a given prefix — so
 * even a bug in template resolution can never produce a number that
 * collides with one already issued.
 *
 * Raw SQL bypasses the tenant-scoping Prisma extension, so schoolId is
 * filtered by hand. `db` may be the plain client or a transaction client —
 * the allocation only "sticks" if the caller's SymbolNumber write commits
 * too, since both run in the same transaction.
 */
export async function nextSymbolNumber(
  db: RawQueryable,
  schoolId: string,
  template: string,
  ctx: SymbolTemplateContext,
): Promise<{ symbolNo: string; sequence: number; prefix: string }> {
  const resolved = resolveNonSeqTokens(template, ctx);
  const seqMatch = resolved.match(/\{SEQ:(\d+)\}/);
  const seqDigits = seqMatch ? Number(seqMatch[1]) : 4;
  const prefix = resolved.replace(/\{SEQ:\d+\}/, "");

  const buildSymbolNo = (seq: number) =>
    resolved.replace(/\{SEQ:\d+\}/, String(seq).padStart(seqDigits, "0"));

  // Fast path: the counter row already exists.
  const updated = await db.$queryRawUnsafe<Array<{ lastNumber: number }>>(
    `UPDATE "SymbolSequence"
        SET "lastNumber" = "lastNumber" + 1, "updatedAt" = now()
      WHERE "schoolId" = $1 AND "prefix" = $2
      RETURNING "lastNumber"`,
    schoolId,
    prefix,
  );
  if (updated.length > 0) {
    const sequence = updated[0].lastNumber;
    return { symbolNo: buildSymbolNo(sequence), sequence, prefix };
  }

  // Slow path — first-ever call for this prefix: seed from whatever's
  // already in SymbolNumber (so a re-run after a partial failure never
  // collides with numbers already issued under the same prefix), then let
  // ON CONFLICT resolve the race if two calls hit this path at once.
  const seeded = await db.$queryRawUnsafe<Array<{ lastNumber: number }>>(
    `INSERT INTO "SymbolSequence" ("id", "schoolId", "prefix", "lastNumber", "createdAt", "updatedAt")
     VALUES (
       $1, $2, $3,
       COALESCE(
         (SELECT MAX("sequence") FROM "SymbolNumber" WHERE "schoolId" = $2 AND "symbolNo" LIKE $3 || '%'),
         0
       ) + 1,
       now(), now()
     )
     ON CONFLICT ("schoolId", "prefix") DO UPDATE
       SET "lastNumber" = "SymbolSequence"."lastNumber" + 1, "updatedAt" = now()
     RETURNING "lastNumber"`,
    randomUUID(),
    schoolId,
    prefix,
  );

  const sequence = seeded[0].lastNumber;
  return { symbolNo: buildSymbolNo(sequence), sequence, prefix };
}
