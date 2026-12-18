import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { env } from "./env";
import { tenantExtension } from "./tenant-extension";

const createClient = () => {
  const { DATABASE_URL, NODE_ENV } = env();
  const adapter = new PrismaPg({ connectionString: DATABASE_URL, max: NODE_ENV === "production" ? 10 : 5 });
  return new PrismaClient({ adapter }).$extends(tenantExtension);
};

export type Db = ReturnType<typeof createClient>;
/** Interactive transaction client. */
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { sikshyastraDb?: Db };

/** Lazily created so `next build` needs no database; reused across dev hot reloads. */
export const db = (): Db => (globalForDb.sikshyastraDb ??= createClient());
