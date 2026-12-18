import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { signToken } from "@/lib/server/core/crypto";
import { db } from "@/lib/server/core/db";
import {
  forgetResolvedHosts,
  platformMaintenance,
  resolveSchool,
  signTenant,
  TENANT_HEADER,
  tenantFromHeaders,
} from "@/lib/server/core/host-tenant";
import { runAsPlatform } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

let koshi: string;

beforeEach(async () => {
  await resetTables();
  forgetResolvedHosts();
  koshi = (await createSchool("koshi")).id;
});

const asPlatform = <T>(fn: () => Promise<T>) => runAsPlatform(fn);

describe("resolveSchool", () => {
  it("finds a school by slug with its status and maintenance", async () => {
    expect(await resolveSchool({ kind: "school", slug: "koshi" })).toEqual({ id: koshi, slug: "koshi", status: "ONBOARDING", maintenance: null });
    expect(await resolveSchool({ kind: "school", slug: "nobody" })).toBeNull();
  });

  it("an archived school resolves to nothing", async () => {
    await asPlatform(() => db().school.update({ where: { id: koshi }, data: { status: "ARCHIVED", archivedAt: new Date() } }));
    expect(await resolveSchool({ kind: "school", slug: "koshi" })).toBeNull();
  });

  it("custom domains resolve only once verified", async () => {
    const domain = await asPlatform(() => db().schoolDomain.create({ data: { schoolId: koshi, host: "portal.koshi.edu.np" } }));
    expect(await resolveSchool({ kind: "custom", host: "portal.koshi.edu.np" })).toBeNull();
    forgetResolvedHosts();
    await asPlatform(() => db().schoolDomain.update({ where: { id: domain.id }, data: { verifiedAt: new Date() } }));
    expect(await resolveSchool({ kind: "custom", host: "portal.koshi.edu.np" })).toMatchObject({ id: koshi });
  });

  it("caches for a few seconds; forgetResolvedHosts drops the cache", async () => {
    await resolveSchool({ kind: "school", slug: "koshi" });
    await asPlatform(() =>
      db().school.update({ where: { id: koshi }, data: { maintenanceAt: new Date(), maintenanceMessage: "Upgrading" } }),
    );
    expect((await resolveSchool({ kind: "school", slug: "koshi" }))?.maintenance).toBeNull();
    forgetResolvedHosts();
    expect((await resolveSchool({ kind: "school", slug: "koshi" }))?.maintenance).toMatchObject({ message: "Upgrading" });
  });
});

describe("platformMaintenance", () => {
  it("is off without the settings row and follows the switch", async () => {
    expect(await platformMaintenance()).toBeNull();
    await db().platformSettings.create({ data: { maintenanceAt: new Date(), maintenanceMessage: "Deploying" } });
    forgetResolvedHosts();
    expect(await platformMaintenance()).toMatchObject({ message: "Deploying" });
  });

  it("the settings table holds one row only", async () => {
    await db().platformSettings.create({ data: {} });
    await expect(db().$executeRaw`INSERT INTO "platform_settings" ("id") VALUES (2)`).rejects.toThrow();
  });
});

describe("tenant header", () => {
  const tenant = { kind: "school" as const, schoolId: "00000000-0000-0000-0000-000000000001", slug: "koshi", status: "ACTIVE" as const };

  it("round-trips through a signed header", () => {
    expect(tenantFromHeaders(new Headers({ [TENANT_HEADER]: signTenant(tenant) }))).toEqual(tenant);
  });

  it("rejects missing, forged or other-purpose tokens", () => {
    expect(tenantFromHeaders(new Headers())).toBeNull();
    const body = Buffer.from(JSON.stringify({ ...tenant, exp: Date.now() + 60_000 })).toString("base64url");
    expect(tenantFromHeaders(new Headers({ [TENANT_HEADER]: `${body}.AAAA` }))).toBeNull();
    expect(tenantFromHeaders(new Headers({ [TENANT_HEADER]: signToken("file-upload", tenant, 60_000) }))).toBeNull();
  });
});
