// Browser-side calls to our API. No server imports here.

import { useState } from "react";

export type ApiFieldError = { path: string; message: string };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: ApiFieldError[];
  readonly details: unknown;
  /** Seconds from a `Retry-After` header (rate limits, lockouts, maintenance). */
  readonly retryAfter: number | null;
  constructor(status: number, code: string, message: string, details?: unknown, retryAfter: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
    this.fields = Array.isArray(details) ? details.filter((d): d is ApiFieldError => typeof d?.path === "string") : [];
  }
}

/**
 * JSON call to `/api/…`. Writes carry a fresh Idempotency-Key unless one is passed (pass the same
 * key when retrying the same submit). Throws ApiError with the server's message.
 */
export async function api<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  opts: { idempotencyKey?: string | false; signal?: AbortSignal } = {},
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (method !== "GET" && opts.idempotencyKey !== false) headers["idempotency-key"] = opts.idempotencyKey ?? crypto.randomUUID();
  let res: Response;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: opts.signal });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", "Network error. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    const retryAfter = Number(res.headers.get("retry-after"));
    throw new ApiError(
      res.status,
      e?.code ?? "HTTP",
      e?.message ?? "Something went wrong. Please try again.",
      e?.details,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
    );
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

/**
 * Idempotency keys for a form: the same body retried (after a network error) reuses its key, so a
 * request that did land is replayed instead of applied twice; a changed body gets a new key.
 */
export function useRetryKey() {
  const [memo] = useState(() => {
    let last: { key: string; body: string } | null = null;
    return {
      keyFor(body: unknown): string {
        const serialized = JSON.stringify(body);
        if (last?.body !== serialized) last = { key: crypto.randomUUID(), body: serialized };
        return last.key;
      },
      /** After an answer from the server (success or refusal) the next submit is a new request. */
      settle(err?: unknown) {
        if (!(err instanceof ApiError && err.code === "NETWORK")) last = null;
      },
    };
  });
  return memo;
}
