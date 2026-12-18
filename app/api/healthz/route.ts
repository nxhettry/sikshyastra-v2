import { connection } from "next/server";
import { db } from "@/lib/server/core/db";
import { handler, json } from "@/lib/server/core/http";
import { logger } from "@/lib/server/core/logger";

const DB_TIMEOUT_MS = 2_000;

const databaseUp = async (): Promise<boolean> => {
  try {
    await Promise.race([
      db().$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("database ping timed out")), DB_TIMEOUT_MS)),
    ]);
    return true;
  } catch (err) {
    logger.error({ err }, "healthz: database unreachable");
    return false;
  }
};

/** Readiness for Caddy and the deploy script: 503 until the database answers. */
export const GET = handler(async () => {
  await connection();
  const ok = await databaseUp();
  return json(
    { ok, database: ok ? "up" : "down", version: process.env.APP_VERSION || "dev", at: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
});
