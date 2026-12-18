import "server-only";
import { classifyHost, type HostKind } from "@/lib/shared/hosts";
import { env } from "./env";
import { type AppError, maintenance, notFound, readOnly, suspended } from "./errors";
import { type HostTenant, type Maintenance, platformMaintenance, type ResolvedSchool, resolveSchool } from "./host-tenant";

/**
 * What the proxy does with a request (design §4.1, §9). Each host only reaches its own route
 * namespace: a school host is rewritten under `/school` and `/api/school`, the console under
 * `/console`, the bare domain under `/site`. A path from another namespace therefore 404s.
 */

export const NAMESPACES = { site: "site", console: "console", school: "school" } as const;

/** Served on every host, with no tenant (load balancer and uptime checks). */
const HOST_AGNOSTIC = new Set(["/api/healthz"]);

/** Writes a READ_ONLY school still accepts: signing in and out, password reset. */
export const READ_ONLY_WRITABLE_PREFIXES = ["/api/auth/"];

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type GateDecision =
  | { type: "next" }
  | { type: "redirect"; location: string }
  | { type: "deny"; error: AppError }
  | { type: "rewrite"; pathname: string; tenant: HostTenant };

export interface GateInput {
  host: HostKind;
  /** For school and custom hosts: the school, or null if none (or archived). */
  school: ResolvedSchool | null;
  platformMaintenance: Maintenance | null;
  method: string;
  pathname: string;
  search: string;
  appDomain: string;
  protocol: "http" | "https";
}

export const namespaced = (namespace: string, pathname: string): string =>
  pathname === "/api" || pathname.startsWith("/api/")
    ? `/api/${namespace}${pathname.slice(4)}`
    : `/${namespace}${pathname === "/" ? "" : pathname}`;

const schoolGate = (input: GateInput, school: ResolvedSchool): AppError | null => {
  const down = input.platformMaintenance ?? school.maintenance;
  if (down) return maintenance(down.message);
  if (school.status === "SUSPENDED") return suspended();
  if (
    school.status === "READ_ONLY" &&
    !SAFE_METHODS.has(input.method.toUpperCase()) &&
    !READ_ONLY_WRITABLE_PREFIXES.some((p) => input.pathname.startsWith(p))
  ) {
    return readOnly("subscription_expired");
  }
  return null;
};

export const decide = (input: GateInput): GateDecision => {
  if (HOST_AGNOSTIC.has(input.pathname)) return { type: "next" };
  const { host } = input;
  switch (host.kind) {
    case "www":
      return { type: "redirect", location: `${input.protocol}://${input.appDomain}${input.pathname}${input.search}` };
    case "site":
      return { type: "rewrite", pathname: namespaced(NAMESPACES.site, input.pathname), tenant: { kind: "site" } };
    case "console":
      return { type: "rewrite", pathname: namespaced(NAMESPACES.console, input.pathname), tenant: { kind: "console" } };
    case "school":
    case "custom": {
      const { school } = input;
      if (!school) return { type: "deny", error: notFound("No school at this address") };
      const blocked = schoolGate(input, school);
      if (blocked) return { type: "deny", error: blocked };
      return {
        type: "rewrite",
        pathname: namespaced(NAMESPACES.school, input.pathname),
        tenant: { kind: "school", schoolId: school.id, slug: school.slug, status: school.status },
      };
    }
    case "unknown":
      return { type: "deny", error: notFound("No school at this address") };
  }
};

/** Gathers what `decide` needs. Lookups are cached per process for a few seconds. */
export const gate = async (req: { method: string; url: string; headers: Headers }): Promise<GateDecision> => {
  const { APP_DOMAIN, APP_PROTOCOL } = env();
  const url = new URL(req.url);
  const host = classifyHost(req.headers.get("host"), APP_DOMAIN);
  const needsSchool = (host.kind === "school" || host.kind === "custom") && !HOST_AGNOSTIC.has(url.pathname);
  const [school, platform] = needsSchool
    ? await Promise.all([resolveSchool(host), platformMaintenance()])
    : [null, null];
  return decide({
    host,
    school,
    platformMaintenance: platform,
    method: req.method,
    pathname: url.pathname,
    search: url.search,
    appDomain: APP_DOMAIN,
    protocol: APP_PROTOCOL,
  });
};
