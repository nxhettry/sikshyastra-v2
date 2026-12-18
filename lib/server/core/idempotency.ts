import "server-only";
import { sha256 } from "./crypto";
import { badRequest } from "./errors";

export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
export const IDEMPOTENCY_HEADER = "idempotency-key";

const KEY = /^[A-Za-z0-9_\-:.]{8,128}$/;

/** Stable JSON: keys sorted and `undefined` dropped, so equal bodies always hash the same. */
export const canonicalJson = (value: unknown): string => {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
};

/** Stored in `idempotency_keys.request_hash`; a reused key with a different hash is refused. */
export const requestHash = (method: string, route: string, body: unknown): Buffer =>
  sha256(`${method.toUpperCase()} ${route}\n${canonicalJson(body)}`);

/** The `Idempotency-Key` header, required on every money POST. */
export const idempotencyKeyFrom = (req: Request): string => {
  const key = req.headers.get(IDEMPOTENCY_HEADER);
  if (!key) throw badRequest("Idempotency-Key header is required");
  if (!KEY.test(key)) throw badRequest("Idempotency-Key must be 8–128 characters of A-Z a-z 0-9 _ - : .");
  return key;
};
