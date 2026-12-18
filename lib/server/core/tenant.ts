import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Which school the current request or job acts for. `platform` is the console and the worker's
 * own bookkeeping: it may touch every school, and only code that means to does so.
 */
export type TenantContext = { kind: "school"; schoolId: string } | { kind: "platform" };

const storage = new AsyncLocalStorage<TenantContext>();

// Awaiting inside the callback matters: Prisma queries are lazy thenables, so returning one
// unawaited would run it after the context has unwound.
const run = <T>(context: TenantContext, fn: () => T | Promise<T>): Promise<T> =>
  storage.run(context, async () => await fn());

export const runWithSchool = <T>(schoolId: string, fn: () => T | Promise<T>): Promise<T> => {
  if (!schoolId) throw new Error("runWithSchool needs a school id");
  return run({ kind: "school", schoolId }, fn);
};

export const runAsPlatform = <T>(fn: () => T | Promise<T>): Promise<T> => run({ kind: "platform" }, fn);

export const tenantContext = (): TenantContext | undefined => storage.getStore();

export const currentSchoolId = (): string => {
  const context = storage.getStore();
  if (context?.kind !== "school") {
    throw new Error("No school context: run school work inside runWithSchool(schoolId, …)");
  }
  return context.schoolId;
};
