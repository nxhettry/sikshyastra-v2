import { describe, expect, it } from "vitest";
import { decide, type GateInput, namespaced } from "@/lib/server/core/gate";
import type { ResolvedSchool } from "@/lib/server/core/host-tenant";

const school: ResolvedSchool = { id: "s1", slug: "koshi", status: "ACTIVE", maintenance: null };

const input = (over: Partial<GateInput>): GateInput => ({
  host: { kind: "school", slug: "koshi" },
  school,
  platformMaintenance: null,
  method: "GET",
  pathname: "/",
  search: "",
  appDomain: "sikshyastra.com",
  protocol: "https",
  ...over,
});

const denied = (over: Partial<GateInput>) => {
  const d = decide(input(over));
  return d.type === "deny" ? { status: d.error.status, code: d.error.code } : d.type;
};

describe("namespaced", () => {
  it.each([
    ["school", "/", "/school"],
    ["school", "/students/1", "/school/students/1"],
    ["school", "/api", "/api/school"],
    ["school", "/api/students", "/api/school/students"],
    ["site", "/apis", "/site/apis"],
  ])("%s %s → %s", (ns, path, expected) => {
    expect(namespaced(ns, path)).toBe(expected);
  });
});

describe("decide", () => {
  it("rewrites each host into its own namespace with its tenant", () => {
    expect(decide(input({ pathname: "/students" }))).toEqual({
      type: "rewrite",
      pathname: "/school/students",
      tenant: { kind: "school", schoolId: "s1", slug: "koshi", status: "ACTIVE" },
    });
    expect(decide(input({ host: { kind: "console" }, pathname: "/api/schools" }))).toEqual({
      type: "rewrite",
      pathname: "/api/console/schools",
      tenant: { kind: "console" },
    });
    expect(decide(input({ host: { kind: "site" }, pathname: "/login" }))).toMatchObject({ pathname: "/site/login" });
  });

  it("redirects www to the bare domain, keeping path and query", () => {
    expect(decide(input({ host: { kind: "www" }, pathname: "/login", search: "?a=1" }))).toEqual({
      type: "redirect",
      location: "https://sikshyastra.com/login?a=1",
    });
  });

  it("healthz passes on every host without a tenant", () => {
    expect(decide(input({ host: { kind: "unknown" }, pathname: "/api/healthz" }))).toEqual({ type: "next" });
  });

  it("unknown hosts and schools (incl. archived, resolved as null) are 404", () => {
    expect(denied({ school: null })).toEqual({ status: 404, code: "NOT_FOUND" });
    expect(denied({ host: { kind: "custom", host: "x.edu.np" }, school: null })).toEqual({ status: 404, code: "NOT_FOUND" });
    expect(denied({ host: { kind: "unknown" } })).toEqual({ status: 404, code: "NOT_FOUND" });
  });

  it("maintenance, school or global, blocks the school entirely", () => {
    const m = { since: "2026-12-18T00:00:00Z", message: "Upgrading" };
    expect(denied({ school: { ...school, maintenance: m } })).toEqual({ status: 503, code: "MAINTENANCE" });
    expect(denied({ platformMaintenance: m, method: "POST", pathname: "/api/auth/login" })).toEqual({ status: 503, code: "MAINTENANCE" });
    const d = decide(input({ platformMaintenance: m }));
    expect(d.type === "deny" && d.error.headers).toEqual({ "Retry-After": "300" });
  });

  it("global maintenance leaves the console and site alone", () => {
    const m = { since: "2026-12-18T00:00:00Z", message: null };
    expect(decide(input({ host: { kind: "console" }, platformMaintenance: m })).type).toBe("rewrite");
    expect(decide(input({ host: { kind: "site" }, platformMaintenance: m })).type).toBe("rewrite");
  });

  it("suspended schools are refused", () => {
    expect(denied({ school: { ...school, status: "SUSPENDED" } })).toEqual({ status: 403, code: "SUSPENDED" });
  });

  it("read-only schools read, sign in and out, but write nothing else", () => {
    const ro = { school: { ...school, status: "READ_ONLY" as const } };
    expect(decide(input({ ...ro, pathname: "/api/students" })).type).toBe("rewrite");
    expect(decide(input({ ...ro, method: "HEAD", pathname: "/api/students" })).type).toBe("rewrite");
    expect(decide(input({ ...ro, method: "POST", pathname: "/api/auth/login" })).type).toBe("rewrite");
    expect(denied({ ...ro, method: "POST", pathname: "/api/students" })).toEqual({ status: 403, code: "READ_ONLY" });
    expect(denied({ ...ro, method: "delete", pathname: "/api/students/1" })).toEqual({ status: 403, code: "READ_ONLY" });
  });

  it("onboarding and grace schools work normally", () => {
    for (const status of ["ONBOARDING", "GRACE"] as const) {
      expect(decide(input({ school: { ...school, status }, method: "POST", pathname: "/api/x" })).type).toBe("rewrite");
    }
  });
});
