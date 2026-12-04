import { AsyncLocalStorage } from "async_hooks";

interface TenantContext {
  schoolId: string | null;
}

const storage = new AsyncLocalStorage<TenantContext>();

// Awaits fn() *inside* the AsyncLocalStorage-active callback rather than
// just returning whatever fn() produces. That matters because Prisma
// operations are lazy thenables: `storage.run({...}, () => prisma.x.y())`
// would return the lazy promise unresolved, so its `.then()` — and the
// tenant-scoping extension it triggers — only fires later, once the
// caller awaits the result, by which point the ALS context has already
// unwound. Awaiting here forces that `.then()` to happen synchronously
// within the active context, so every caller is safe regardless of
// whether fn() itself awaits internally before returning.
export const runWithSchool = <T>(schoolId: string, fn: () => T): Promise<Awaited<T>> => {
  return storage.run({ schoolId }, async () => await fn()) as Promise<Awaited<T>>;
};

export const runWithoutTenant = <T>(fn: () => T): T => {
  return storage.run({ schoolId: null }, fn);
};

export const getCurrentSchoolId = (): string => {
  const context = storage.getStore();
  if (!context || !context.schoolId) {
    throw new Error(
      "Tenant context is missing. Every tenant-scoped query must run inside runWithSchool(schoolId, ...)."
    );
  }
  return context.schoolId;
};

export const hasTenantContext = (): boolean => {
  const context = storage.getStore();
  return Boolean(context && context.schoolId);
};
