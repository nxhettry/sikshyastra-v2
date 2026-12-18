import "server-only";

export interface TtlCache<V> {
  /** Cached value, or `load()` once for concurrent callers of the same key. */
  get: (key: string, load: () => Promise<V>) => Promise<V>;
  delete: (key: string) => void;
  clear: () => void;
}

/**
 * Small per-process cache for hot lookups (host → school). Entries live `ttlMs`; the oldest go
 * once `max` is reached. In-flight loads are shared so a burst triggers one query.
 */
export const ttlCache = <V>({ ttlMs, max = 1000 }: { ttlMs: number; max?: number }): TtlCache<V> => {
  const entries = new Map<string, { value: Promise<V>; expires: number }>();
  return {
    get(key, load) {
      const now = Date.now();
      const hit = entries.get(key);
      if (hit && hit.expires > now) return hit.value;
      if (entries.size >= max) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
      const value = load();
      entries.set(key, { value, expires: now + ttlMs });
      // A failed load is not cached.
      value.catch(() => entries.get(key)?.value === value && entries.delete(key));
      return value;
    },
    delete: (key) => void entries.delete(key),
    clear: () => entries.clear(),
  };
};
