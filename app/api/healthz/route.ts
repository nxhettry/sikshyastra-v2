import { connection } from "next/server";
import { handler, json } from "@/lib/server/core/http";

/** Liveness for Caddy and the deploy script. The database check joins once the client exists (1.7). */
export const GET = handler(async () => {
  await connection();
  return json(
    { ok: true, version: process.env.APP_VERSION ?? "dev", at: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
});
