import { afterEach, describe, expect, it, vi } from "vitest";
import { ttlCache } from "@/lib/server/core/ttl-cache";

afterEach(() => vi.useRealTimers());

describe("ttlCache", () => {
  it("shares one load between concurrent callers and expires after the ttl", async () => {
    vi.useFakeTimers();
    const cache = ttlCache<number>({ ttlMs: 1000 });
    const load = vi.fn(async () => 1);
    await Promise.all([cache.get("k", load), cache.get("k", load)]);
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1001);
    await cache.get("k", load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("does not keep a failed load", async () => {
    const cache = ttlCache<number>({ ttlMs: 1000 });
    await expect(cache.get("k", () => Promise.reject(new Error("db down")))).rejects.toThrow("db down");
    expect(await cache.get("k", async () => 2)).toBe(2);
  });

  it("evicts the oldest entry at max size", async () => {
    const cache = ttlCache<string>({ ttlMs: 10_000, max: 2 });
    await cache.get("a", async () => "a");
    await cache.get("b", async () => "b");
    await cache.get("c", async () => "c");
    const reload = vi.fn(async () => "a2");
    expect(await cache.get("a", reload)).toBe("a2");
    expect(await cache.get("c", async () => "x")).toBe("c");
  });
});
