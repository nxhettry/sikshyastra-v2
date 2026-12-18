import "server-only";
import { headers } from "next/headers";
import { notFound } from "./errors";
import { type HostTenant, tenantFromHeaders } from "./host-tenant";
import { type HandlerArgs, type HandlerOptions, handler } from "./http";
import { runAsPlatform, runWithSchool } from "./tenant";

export type SchoolTenant = Extract<HostTenant, { kind: "school" }>;
type RouteParams = Record<string, string | string[]>;

/** Route under `app/api/school`: runs inside the school's tenant context. */
export const schoolHandler = <P extends RouteParams = Record<string, string>>(
  fn: (args: HandlerArgs<P> & { school: SchoolTenant }) => Promise<Response>,
  options?: HandlerOptions,
) =>
  handler<P>(async (args) => {
    const tenant = tenantFromHeaders(args.req.headers);
    if (tenant?.kind !== "school") throw notFound();
    return runWithSchool(tenant.schoolId, () => fn({ ...args, school: tenant }));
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

/** The tenant of the page being rendered (server components). */
export const pageTenant = async (): Promise<HostTenant | null> => tenantFromHeaders(await headers());
