import "server-only";
import type { SchoolStatus } from "@/lib/generated/prisma/client";
import type { HostKind } from "@/lib/shared/hosts";
import { signToken, verifyToken } from "./crypto";
import { db } from "./db";
import { runAsPlatform } from "./tenant";
import { ttlCache } from "./ttl-cache";

/**
 * Host → school (design §4.1). The proxy resolves the host once per request and passes the result
 * to routes in a signed `x-sk-tenant` header; routes trust only that header, never the Host.
 */

export const TENANT_HEADER = "x-sk-tenant";
const TENANT_TOKEN = "tenant";
const TENANT_TTL_MS = 60_000;
/** How stale a school's status or maintenance switch may be in one process. */
export const HOST_CACHE_TTL_MS = 10_000;

export interface Maintenance {
  since: string;
  message: string | null;
}

export interface ResolvedSchool {
  id: string;
  slug: string;
  status: SchoolStatus;
  maintenance: Maintenance | null;
}

const maintenanceOf = (at: Date | null, message: string | null): Maintenance | null =>
  at ? { since: at.toISOString(), message } : null;

const SCHOOL_SELECT = { id: true, slug: true, status: true, maintenanceAt: true, maintenanceMessage: true } as const;

/** Archived schools resolve to nothing: they look exactly like an unknown address. */
const loadSchool = async (host: Extract<HostKind, { kind: "school" | "custom" }>): Promise<ResolvedSchool | null> => {
  const school = await runAsPlatform(() =>
    host.kind === "school"
      ? db().school.findUnique({ where: { slug: host.slug }, select: SCHOOL_SELECT })
      : db()
          .schoolDomain.findFirst({ where: { host: host.host, verifiedAt: { not: null } }, select: { school: { select: SCHOOL_SELECT } } })
          .then((d) => d?.school ?? null),
  );
  if (!school || school.status === "ARCHIVED") return null;
  return {
    id: school.id,
    slug: school.slug,
    status: school.status,
    maintenance: maintenanceOf(school.maintenanceAt, school.maintenanceMessage),
  };
};

const schoolCache = ttlCache<ResolvedSchool | null>({ ttlMs: HOST_CACHE_TTL_MS });
const platformCache = ttlCache<Maintenance | null>({ ttlMs: HOST_CACHE_TTL_MS, max: 1 });

export const resolveSchool = (host: Extract<HostKind, { kind: "school" | "custom" }>): Promise<ResolvedSchool | null> =>
  schoolCache.get(host.kind === "school" ? `s:${host.slug}` : `d:${host.host}`, () => loadSchool(host));

/** Global maintenance switch (no row = off). */
export const platformMaintenance = (): Promise<Maintenance | null> =>
  platformCache.get("platform", async () => {
    const row = await db().platformSettings.findUnique({ where: { id: 1 } });
    return row ? maintenanceOf(row.maintenanceAt, row.maintenanceMessage) : null;
  });

/** After the console changes a school or the platform switch, so this process sees it at once. */
export const forgetResolvedHosts = (): void => {
  schoolCache.clear();
  platformCache.clear();
};

export type HostTenant =
  | { kind: "school"; schoolId: string; slug: string; status: SchoolStatus }
  | { kind: "console" }
  | { kind: "site" };

export const signTenant = (tenant: HostTenant): string => signToken(TENANT_TOKEN, tenant, TENANT_TTL_MS);

/** The tenant the proxy resolved, or null if the header is missing or forged. */
export const tenantFromHeaders = (headers: Headers): HostTenant | null => {
  const value = headers.get(TENANT_HEADER);
  return value ? verifyToken<HostTenant>(TENANT_TOKEN, value) : null;
};
