import "server-only";
import { randomUUID } from "node:crypto";
import { isIP } from "node:net";

/** Who and where a request came from: recorded on sessions, login attempts and the activity log. */
export interface RequestMeta {
  requestId: string;
  ip: string | null;
  userAgent: string | null;
}

const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const requestIdFrom = (headers: Headers): string => {
  const incoming = headers.get("x-request-id");
  return incoming && REQUEST_ID.test(incoming) ? incoming : randomUUID();
};

/**
 * Caddy is the only ingress and overwrites `X-Forwarded-For` with the client address, so its
 * first entry is trustworthy. Non-IP values are dropped because the value goes into `inet` columns.
 */
export const clientIp = (headers: Headers): string | null => {
  for (const candidate of [headers.get("x-forwarded-for")?.split(",")[0], headers.get("x-real-ip")]) {
    const value = candidate?.trim();
    if (value && isIP(value)) return value;
  }
  return null;
};

export const requestMeta = (req: Request, requestId: string): RequestMeta => {
  const ua = req.headers.get("user-agent");
  return { requestId, ip: clientIp(req.headers), userAgent: ua ? ua.slice(0, 512) : null };
};
