import pg from "pg";
import { db } from "@/lib/server/core/db";
import { runAsPlatform } from "@/lib/server/core/tenant";

/** Empties every table. Replica mode skips the append-only and FK triggers for the truncate. */
export const resetTables = async (): Promise<void> => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
    );
    await client.query("BEGIN");
    await client.query("SET LOCAL session_replication_role = replica");
    await client.query(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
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
