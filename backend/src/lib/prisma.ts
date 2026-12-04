import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config as loadEnv } from "dotenv";
import { Pool } from "pg";
import { resolve } from "path";
import { getCurrentSchoolId } from "./tenant-context";
import {
  TENANT_SCOPED_MODELS,
  KNOWN_OPERATIONS,
  SINGULAR_WHERE_OPERATIONS,
  PLURAL_WHERE_OPERATIONS,
  CREATE_OPERATIONS,
  CREATE_MANY_OPERATIONS,
  UPSERT_OPERATIONS,
  UPDATE_MANY_RETURN_OPERATIONS,
} from "./tenant-scoped-models";

const envCandidates = [
  resolve(__dirname, "../../.env"),
  resolve(__dirname, "../../.env.local"),
  resolve(__dirname, "../../../.env"),
  resolve(__dirname, "../../../.env.local"),
];

for (const envPath of envCandidates) {
  loadEnv({ path: envPath, override: false });
}

const globalForPrisma = global as unknown as {
  prisma?: ReturnType<typeof createTenantScopedClient>;
  prismaPool?: Pool;
};

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

function createTenantScopedClient(pool: Pool) {
  const basePrisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  // Enforces tenant isolation for every model in TENANT_SCOPED_MODELS: every
  // query is filtered by the current request's schoolId (from AsyncLocalStorage,
  // see tenant-context.ts), and every write is stamped with it. A query on a
  // tenant-scoped model outside an active tenant context throws instead of
  // silently returning/writing cross-tenant data — see getCurrentSchoolId().
  //
  // Known limitation: nested writes through relations (e.g. `student.create({
  // data: { guardians: { create: [...] } } })`) are NOT separately intercepted —
  // only the top-level operation is. The nested row's NOT NULL schoolId column
  // will reject a write that omits it, which is a safe, loud failure rather than
  // a silent cross-tenant leak. Call sites doing this must pass schoolId explicitly
  // in the nested `data`.
  return basePrisma.$extends({
    name: "tenant-scoping",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_SCOPED_MODELS.has(model)) {
            return query(args);
          }

          // Reject anything the extension hasn't been explicitly taught to scope —
          // a new Prisma operation must fail loudly here, not run unscoped.
          if (!KNOWN_OPERATIONS.has(operation)) {
            throw new Error(
              `Tenant-scoping extension does not know how to scope "${model}.${operation}". ` +
                `Add it to tenant-scoped-models.ts after reviewing how it needs to be scoped.`
            );
          }

          const schoolId = getCurrentSchoolId();
          const scopedArgs = args as Record<string, unknown>;

          if (
            SINGULAR_WHERE_OPERATIONS.has(operation) ||
            PLURAL_WHERE_OPERATIONS.has(operation) ||
            UPDATE_MANY_RETURN_OPERATIONS.has(operation)
          ) {
            scopedArgs.where = { ...(scopedArgs.where as Record<string, unknown> | undefined), schoolId };
          }

          if (CREATE_OPERATIONS.has(operation)) {
            scopedArgs.data = { ...(scopedArgs.data as Record<string, unknown>), schoolId };
          }

          if (CREATE_MANY_OPERATIONS.has(operation) && Array.isArray(scopedArgs.data)) {
            scopedArgs.data = (scopedArgs.data as Record<string, unknown>[]).map((row) => ({
              ...row,
              schoolId,
            }));
          }

          if (UPSERT_OPERATIONS.has(operation)) {
            scopedArgs.where = { ...(scopedArgs.where as Record<string, unknown> | undefined), schoolId };
            scopedArgs.create = { ...(scopedArgs.create as Record<string, unknown>), schoolId };
          }

          return query(scopedArgs as typeof args);
        },
      },
    },
  });
}

const pool =
  globalForPrisma.prismaPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

const prisma = globalForPrisma.prisma || createTenantScopedClient(pool);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaPool = pool;
}

export default prisma;
