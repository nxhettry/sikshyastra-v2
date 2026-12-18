import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { tenantContext } from "./tenant";
import { SCHOOL_MODELS, SHARED_MODELS } from "./tenant-models";

export class TenantViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantViolation";
  }
}

const FILTERED = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
  "upsert",
]);

const READS = new Set(["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"]);

type Row = Record<string, unknown>;

const stamp = (model: string, data: unknown, schoolId: string): Row => {
  const row = (data ?? {}) as Row;
  if ("school" in row) throw new TenantViolation(`${model}: write school-owned rows with the schoolId scalar, not the school relation`);
  if (row.schoolId !== undefined && row.schoolId !== schoolId) {
    throw new TenantViolation(`${model}: row belongs to another school`);
  }
  return { ...row, schoolId };
};

const guardMove = (model: string, data: unknown, schoolId: string): void => {
  const value = (data as Row | undefined)?.schoolId;
  if (value === undefined) return;
  const target = typeof value === "object" && value !== null && "set" in value ? (value as { set: unknown }).set : value;
  if (target !== schoolId) throw new TenantViolation(`${model}: rows cannot move between schools`);
};

const scopeArgs = (model: string, operation: string, args: Row, schoolId: string, readsGlobal: boolean): Row => {
  const next: Row = { ...args };

  if (FILTERED.has(operation)) {
    const filter = readsGlobal && READS.has(operation) ? { OR: [{ schoolId }, { schoolId: null }] } : { schoolId };
    const where = (args.where ?? {}) as Row;
    if (where.schoolId !== undefined && where.schoolId !== schoolId && !readsGlobal) {
      throw new TenantViolation(`${model}: query names another school`);
    }
    // Unique keys stay at the top level (required by findUnique/update/delete); the filter rides in AND.
    const and = Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : [];
    next.where = { ...where, AND: [...and, filter] };
  }

  switch (operation) {
    case "create":
      next.data = stamp(model, args.data, schoolId);
      break;
    case "createMany":
    case "createManyAndReturn":
      next.data = (Array.isArray(args.data) ? args.data : [args.data]).map((row) => stamp(model, row, schoolId));
      break;
    case "upsert":
      next.create = stamp(model, args.create, schoolId);
      guardMove(model, args.update, schoolId);
      break;
    case "update":
    case "updateMany":
    case "updateManyAndReturn":
      guardMove(model, args.data, schoolId);
      break;
  }
  return next;
};

/**
 * Tenant isolation for every Prisma model call (raw SQL is not covered: it must name school_id).
 * - school context: school-owned and shared models are filtered to the school and writes are stamped;
 * - platform context: no filter;
 * - no context: school-owned and shared models refuse to run, global models (schools, plans …) work.
 */
export const tenantExtension = Prisma.defineExtension({
  name: "tenant",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const shared = SHARED_MODELS.get(model);
        if (!SCHOOL_MODELS.has(model) && !shared) return query(args);

        const context = tenantContext();
        if (!context) throw new TenantViolation(`${model}.${operation} ran outside runWithSchool/runAsPlatform`);
        if (context.kind === "platform") return query(args);

        return query(scopeArgs(model, operation, (args ?? {}) as Row, context.schoolId, shared?.readsGlobal ?? false) as typeof args);
      },
    },
  },
});
