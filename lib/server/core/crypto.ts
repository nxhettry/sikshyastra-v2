import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export const sha256 = (value: string | Uint8Array): Buffer<ArrayBuffer> => createHash("sha256").update(value).digest();

export const sha256Hex = (value: string | Uint8Array): string => sha256(value).toString("hex");

/** Keyed with SESSION_SECRET; `purpose` keeps a token minted for one use from passing as another. */
const mac = (purpose: string, body: string): Buffer =>
  createHmac("sha256", Buffer.from(env().SESSION_SECRET, "base64")).update(`${purpose}\n${body}`).digest();

/** A tamper-proof, expiring `body.mac` token carrying `payload` (readable by the holder, not secret). */
export const signToken = (purpose: string, payload: object, ttlMs: number, now = Date.now()): string => {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: now + ttlMs })).toString("base64url");
  return `${body}.${mac(purpose, body).toString("base64url")}`;
};

/** The payload, or null if the token is malformed, forged, for another purpose or expired. */
export const verifyToken = <T>(purpose: string, token: string, now = Date.now()): T | null => {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const expected = mac(purpose, body);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const { exp, ...payload } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof exp === "number" && exp > now ? (payload as T) : null;
  } catch {
    return null;
  }
};
