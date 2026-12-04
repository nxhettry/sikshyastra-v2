const TTL_MS = 30 * 60 * 1000;

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

class ScheduleCache {
  private readonly store = new Map<string, CacheEntry>();

  set(key: string, data: unknown): void {
    this.store.set(key, { data, expiresAt: Date.now() + TTL_MS });
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.data as T;
  }

  clear(): void {
    this.store.clear();
  }
}

export const scheduleCache = new ScheduleCache();
