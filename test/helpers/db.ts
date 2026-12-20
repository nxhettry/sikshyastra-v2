import pg from "pg";
import { db } from "@/lib/server/core/db";
import { runAsPlatform } from "@/lib/server/core/tenant";

/**
 * Empties every table. The append-only tables refuse TRUNCATE through a trigger, so those triggers
 * are switched off for the transaction; the table owner may do that without superuser rights.
 */
export const resetTables = async (): Promise<void> => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
    );
    const { rows: guarded } = await client.query<{ table: string }>(
      `SELECT DISTINCT c.relname AS "table" FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND NOT t.tgisinternal AND (t.tgtype & 32) <> 0`,
    );
    await client.query("BEGIN");
    for (const { table } of guarded) await client.query(`ALTER TABLE "${table}" DISABLE TRIGGER USER`);
    await client.query(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
    for (const { table } of guarded) await client.query(`ALTER TABLE "${table}" ENABLE TRIGGER USER`);
    await client.query("COMMIT");
  } finally {
    await client.end();
  }
};

let planSeq = 0;

/** A plan and a school, created as the platform. */
export const createSchool = (slug: string) =>
  runAsPlatform(async () => {
    const plan = await db().plan.create({ data: { code: `plan-${++planSeq}-${slug}`, name: "Test", pricePerYear: "0" } });
    return db().school.create({ data: { slug, nameEn: `${slug} school`, planId: plan.id } });
  });
