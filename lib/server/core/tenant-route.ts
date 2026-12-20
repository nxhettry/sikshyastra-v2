import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { sessionTokenFrom } from "@/lib/server/auth/session-cookie";
import { type AuthSession, resolveSession } from "@/lib/server/auth/service";
import { notFound, unauthenticated } from "./errors";
import { type HostTenant, tenantFromHeaders } from "./host-tenant";
import { type HandlerArgs, type HandlerOptions, handler } from "./http";
import { runAsPlatform, runWithSchool } from "./tenant";

export type SchoolTenant = Extract<HostTenant, { kind: "school" }>;
type RouteParams = Record<string, string | string[]>;

export type PublicSchoolArgs<P> = HandlerArgs<P> & { school: SchoolTenant };
export type SchoolArgs<P> = PublicSchoolArgs<P> & { session: AuthSession };

/** Route under `app/api/school` that needs no sign-in (signing in, password reset): tenant context only. */
export const publicSchoolHandler = <P extends RouteParams = Record<string, string>>(
  fn: (args: PublicSchoolArgs<P>) => Promise<Response>,
  options?: HandlerOptions,
) =>
  handler<P>(async (args) => {
    const tenant = tenantFromHeaders(args.req.headers);
    if (tenant?.kind !== "school") throw notFound();
    return runWithSchool(tenant.schoolId, () => fn({ ...args, school: tenant }));
  }, options);

/** Route under `app/api/school`: the school's tenant context and a live session, or 401. */
export const schoolHandler = <P extends RouteParams = Record<string, string>>(
  fn: (args: SchoolArgs<P>) => Promise<Response>,
  options?: HandlerOptions,
) =>
  publicSchoolHandler<P>(async (args) => {
    const session = await resolveSession(sessionTokenFrom(args.req.headers.get("cookie")));
    if (!session) throw unauthenticated();
    return fn({ ...args, session });
  }, options);

/** Route under `app/api/console`: platform context. Platform auth joins in 2.8. */
export const consoleHandler = <P extends RouteParams = Record<string, string>>(
  fn: (args: HandlerArgs<P>) => Promise<Response>,
  options?: HandlerOptions,
) =>
  handler<P>(async (args) => {
    if (tenantFromHeaders(args.req.headers)?.kind !== "console") throw notFound();
    return runAsPlatform(() => fn(args));
  }, options);

/**
 * The tenant of the page being rendered (server components). Request-time only: `io()` keeps the
 * token's expiry check (a clock read) out of the prerendered shell.
 */
export const pageTenant = async (): Promise<HostTenant | null> => {
  const requestHeaders = await headers();
  await io();
  return tenantFromHeaders(requestHeaders);
};
