import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as loginRoute } from "@/app/api/school/auth/login/route";
import { POST as logoutRoute } from "@/app/api/school/auth/logout/route";
import { hashPassword } from "@/lib/server/auth/password";
import { db } from "@/lib/server/core/db";
import { signTenant, TENANT_HEADER } from "@/lib/server/core/host-tenant";
import { schoolHandler } from "@/lib/server/core/tenant-route";
import { runWithSchool } from "@/lib/server/core/tenant";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

const ORIGIN = "https://koshi.sikshyastra.test";
let schoolId: string;

const post = (path: string, body: unknown, extra: Record<string, string> = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: {
      host: "koshi.sikshyastra.test",
      origin: ORIGIN,
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.9",
      [TENANT_HEADER]: signTenant({ kind: "school", schoolId, slug: "koshi", status: "ACTIVE" }),
      ...extra,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const cookiePair = (res: Response) => res.headers.get("set-cookie")?.split(";")[0] ?? "";

beforeEach(async () => {
  await resetTables();
  schoolId = (await createSchool("koshi")).id;
  const passwordHash = await hashPassword("Koshi@2083");
  await runWithSchool(schoolId, () =>
    db().user.create({ data: { schoolId, kind: "STAFF", status: "ACTIVE", nameEn: "Anju", username: "anju", passwordHash } }),
  );
});

describe("POST /api/auth/login", () => {
  it("sets the session cookie and returns the user, which then passes schoolHandler", async () => {
    const res = await loginRoute(post("/api/school/auth/login", { identifier: "anju", password: "Koshi@2083" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("set-cookie")).toMatch(/^__Host-sk_session=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; SameSite=Lax; Secure$/);
    expect((await res.json()).user).toMatchObject({ nameEn: "Anju" });

    const me = schoolHandler(async ({ session }) => Response.json({ id: session.user.id }));
    const ok = await me(new Request(`${ORIGIN}/api/x`, { headers: { cookie: cookiePair(res), [TENANT_HEADER]: post("/", {}).headers.get(TENANT_HEADER)! } }));
    expect(ok.status).toBe(200);
  });

  it("answers wrong details with 401 and no cookie", async () => {
    const res = await loginRoute(post("/api/school/auth/login", { identifier: "anju", password: "nope" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect((await res.json()).error.code).toBe("UNAUTHENTICATED");
  });

  it("refuses a cross-origin post", async () => {
    const res = await loginRoute(post("/api/school/auth/login", { identifier: "anju", password: "Koshi@2083" }, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
  });

  it("refuses oversized bodies", async () => {
    const res = await loginRoute(post("/api/school/auth/login", { identifier: "anju", password: "x".repeat(5000) }));
    expect(res.status).toBe(413);
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the session and clears the cookie, signed in or not", async () => {
    const login = await loginRoute(post("/api/school/auth/login", { identifier: "anju", password: "Koshi@2083" }));
    const res = await logoutRoute(post("/api/school/auth/logout", undefined, { cookie: cookiePair(login) }));
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toMatch(/Max-Age=0$/);
    expect(await runWithSchool(schoolId, () => db().session.count({ where: { revokedAt: null } }))).toBe(0);
    expect((await logoutRoute(post("/api/school/auth/logout", undefined))).status).toBe(204);
  });
});
