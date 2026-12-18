import { beforeAll, describe, expect, it } from "vitest";
import { signTenant, TENANT_HEADER } from "@/lib/server/core/host-tenant";
import { currentSchoolId, tenantContext } from "@/lib/server/core/tenant";
import { consoleHandler, schoolHandler } from "@/lib/server/core/tenant-route";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

const SCHOOL = { kind: "school" as const, schoolId: "00000000-0000-0000-0000-0000000000aa", slug: "koshi", status: "ACTIVE" as const };

const request = (tenant?: Parameters<typeof signTenant>[0]) =>
  new Request("https://koshi.sikshyastra.test/api/x", {
    headers: tenant ? { [TENANT_HEADER]: signTenant(tenant) } : {},
  });

const schoolRoute = schoolHandler(async ({ school }) => Response.json({ slug: school.slug, context: currentSchoolId() }));
const consoleRoute = consoleHandler(async () => Response.json({ context: tenantContext()?.kind }));

describe("schoolHandler", () => {
  it("runs inside the school the proxy resolved", async () => {
    const res = await schoolRoute(request(SCHOOL));
    expect(await res.json()).toEqual({ slug: "koshi", context: SCHOOL.schoolId });
  });

  it("404s without a valid school tenant", async () => {
    expect((await schoolRoute(request())).status).toBe(404);
    expect((await schoolRoute(request({ kind: "console" }))).status).toBe(404);
    const forged = new Request("https://x/api/x", { headers: { [TENANT_HEADER]: "e30.AAAA" } });
    expect((await schoolRoute(forged)).status).toBe(404);
  });
});

describe("consoleHandler", () => {
  it("runs as the platform on the console host only", async () => {
    expect(await (await consoleRoute(request({ kind: "console" }))).json()).toEqual({ context: "platform" });
    expect((await consoleRoute(request(SCHOOL))).status).toBe(404);
  });
});
