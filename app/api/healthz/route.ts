import { connection } from "next/server";

/** Liveness for Caddy and the deploy script. The database check joins once the client exists (1.7). */
export async function GET() {
  await connection();
  return Response.json(
    { ok: true, version: process.env.APP_VERSION ?? "dev", at: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
