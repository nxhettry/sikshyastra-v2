import { beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { conflict } from "@/lib/server/core/errors";
import { handler, json, parseJson, parseQuery } from "@/lib/server/core/http";
import { useTestEnv } from "../helpers/env";

beforeAll(useTestEnv);

const url = "https://koshi.sikshyastra.test/api/things";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    body,
    headers: { host: "koshi.sikshyastra.test", origin: "https://koshi.sikshyastra.test", ...headers },
  });

const readError = async (res: Response) => ((await res.json()) as { error: Record<string, unknown> }).error;

describe("handler", () => {
  const ok = handler(async () => json({ ok: true }));

  it("echoes a valid request id and invents one otherwise", async () => {
    const res = await ok(new Request(url, { headers: { "x-request-id": "abc_123" } }));
    expect(res.headers.get("x-request-id")).toBe("abc_123");
    const other = await ok(new Request(url, { headers: { "x-request-id": "bad id!" } }));
    expect(other.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("passes route params through", async () => {
    const route = handler<{ id: string }>(async ({ params }) => json(params));
    const res = await route(new Request(url), { params: Promise.resolve({ id: "42" }) });
    expect(await res.json()).toEqual({ id: "42" });
  });

  it("maps AppError, ZodError, database errors and unknown errors", async () => {
    const throwing = (err: unknown) => handler(async () => Promise.reject(err))(new Request(url));

    const appErr = await throwing(conflict("Stale", { reason: "STALE_VERSION" }));
    expect(appErr.status).toBe(409);
    expect(await readError(appErr)).toMatchObject({ code: "CONFLICT", message: "Stale", details: { reason: "STALE_VERSION" } });

    const zodErr = await throwing(z.object({ name: z.string() }).safeParse({}).error);
    expect(zodErr.status).toBe(422);
    expect(await readError(zodErr)).toMatchObject({ code: "VALIDATION", details: [{ path: "name" }] });

    const unique = await throwing(Object.assign(new Error("dup"), { code: "P2002" }));
    expect(unique.status).toBe(409);

    const unknown = await throwing(new Error("password=hunter2 in a stack"));
    expect(unknown.status).toBe(500);
    const body = await readError(unknown);
    expect(body).toMatchObject({ code: "INTERNAL", message: "Something went wrong" });
    expect(JSON.stringify(body)).not.toContain("hunter2");
  });
});

describe("CSRF", () => {
  const route = handler(async () => json({ ok: true }));

  it("allows same-host origins and safe methods", async () => {
    expect((await route(post("{}"))).status).toBe(200);
    expect((await route(new Request(url, { headers: { origin: "https://evil.example" } }))).status).toBe(200);
  });

  it("refuses another school's origin and foreign origins", async () => {
    expect((await route(post("{}", { origin: "https://other.sikshyastra.test" }))).status).toBe(403);
    expect((await route(post("{}", { origin: "http://koshi.sikshyastra.test" }))).status).toBe(403);
    expect((await route(post("{}", { origin: "https://evil.example" }))).status).toBe(403);
  });

  it("without Origin accepts only Sec-Fetch-Site: same-origin", async () => {
    const bare = (headers: Record<string, string>) => new Request(url, { method: "POST", body: "{}", headers });
    expect((await route(bare({ "sec-fetch-site": "same-origin" }))).status).toBe(200);
    expect((await route(bare({ "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect((await route(bare({}))).status).toBe(403);
  });

  it("can be turned off for machine clients", async () => {
    const machine = handler(async () => json({ ok: true }), { csrf: false });
    expect((await machine(post("{}", { origin: "https://evil.example" }))).status).toBe(200);
  });
});

describe("parseJson", () => {
  const schema = z.object({ n: z.number() });
  const parse = (req: Request, max?: number) =>
    handler(async ({ req: r }) => json(await parseJson(r, schema, max)))(req);

  it("parses a valid body", async () => {
    expect(await (await parse(post('{"n":1}'))).json()).toEqual({ n: 1 });
  });

  it("400 on bad JSON, 422 on wrong shape, 413 when too large", async () => {
    expect((await parse(post("{nope"))).status).toBe(400);
    expect((await parse(post('{"n":"1"}'))).status).toBe(422);
    expect((await parse(post(JSON.stringify({ n: 1, pad: "x".repeat(100) })), 50)).status).toBe(413);
  });
});

describe("parseQuery", () => {
  it("keeps repeated keys as arrays", () => {
    const req = new Request(`${url}?q=ram&status=ACTIVE&status=ON_HOLD`);
    const schema = z.object({ q: z.string(), status: z.array(z.string()) });
    expect(parseQuery(req, schema)).toEqual({ q: "ram", status: ["ACTIVE", "ON_HOLD"] });
  });

  it("throws a ZodError the handler maps to 422", async () => {
    const route = handler(async ({ req }) => json(parseQuery(req, z.object({ page: z.coerce.number().int() }))));
    expect((await route(new Request(`${url}?page=x`))).status).toBe(422);
  });
});

