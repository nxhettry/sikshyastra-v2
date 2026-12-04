/**
 * Guards the tenant-isolation invariant:
 *
 *   npx ts-node --transpile-only scripts/verify-tenant-scoping.ts
 *
 * Every model carrying a `schoolId` column must be listed in
 * TENANT_SCOPED_MODELS, or the client extension in prisma.ts never filters
 * it and any school can read and write another school's rows by id. The
 * list is maintained by hand, so a model added without touching it is
 * silently unscoped — this reads schema.prisma and fails on the difference.
 *
 * Read-only; touches no data. Exits non-zero if any model is unscoped.
 */
import { readFileSync } from "fs";
import { resolve } from "path";
import { TENANT_SCOPED_MODELS } from "../src/lib/tenant-scoped-models";

// The tenant table itself and the cross-tenant platform identity, neither of
// which is scoped by a schoolId of its own (see tenant-scoped-models.ts).
const INTENTIONALLY_UNSCOPED = new Set(["School", "PlatformAdmin"]);

const schema = readFileSync(resolve(__dirname, "../prisma/schema.prisma"), "utf8");
const modelBlocks = schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm);

const unscoped: string[] = [];
const listedButAbsent: string[] = [];
const withSchoolId = new Set<string>();

for (const [, name, body] of modelBlocks) {
  if (!/^\s+schoolId\s+String/m.test(body)) continue;
  withSchoolId.add(name);
  if (INTENTIONALLY_UNSCOPED.has(name)) continue;
  if (!TENANT_SCOPED_MODELS.has(name)) unscoped.push(name);
}

for (const listed of TENANT_SCOPED_MODELS) {
  if (!withSchoolId.has(listed)) listedButAbsent.push(listed);
}

console.log(`Models with a schoolId column: ${withSchoolId.size}`);
console.log(`Models listed as tenant-scoped: ${TENANT_SCOPED_MODELS.size}`);

if (listedButAbsent.length > 0) {
  console.log(
    `\nListed as tenant-scoped but carry no schoolId column (stale entries):\n  ${listedButAbsent.join("\n  ")}`,
  );
}

if (unscoped.length > 0) {
  console.error(
    `\nFAIL  ${unscoped.length} model(s) carry a schoolId but are NOT tenant-scoped:\n  ${unscoped.join("\n  ")}\n\n` +
      `Add them to TENANT_SCOPED_MODELS after reviewing how each needs to be scoped.`,
  );
  process.exit(1);
}

console.log("\nPASS  every model with a schoolId column is tenant-scoped");
