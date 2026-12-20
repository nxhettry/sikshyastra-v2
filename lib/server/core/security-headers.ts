import "server-only";
import { env } from "./env";

/**
 * Sent on every response the proxy handles (design §18). Scripts allow 'unsafe-inline' because
 * cacheComponents prerenders static shells, which cannot carry a per-request nonce; everything
 * else is locked to this origin plus the file storage endpoint (signed uploads and downloads).
 */
export const buildSecurityHeaders = ({
  protocol,
  storageOrigin,
  dev,
}: {
  protocol: "http" | "https";
  storageOrigin: string;
  dev: boolean;
}): Record<string, string> => {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${storageOrigin}`,
    "font-src 'self' data:",
    `connect-src 'self' ${storageOrigin}${dev ? " ws:" : ""}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(protocol === "https" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  return {
    "content-security-policy": csp,
    "x-frame-options": "DENY",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(self), microphone=(), geolocation=(), payment=(), usb=()",
    "cross-origin-opener-policy": "same-origin",
    ...(protocol === "https" ? { "strict-transport-security": "max-age=63072000; includeSubDomains" } : {}),
  };
};

let cached: Record<string, string> | undefined;

export const securityHeaders = (): Record<string, string> => {
  if (!cached) {
    const { APP_PROTOCOL, S3_ENDPOINT, NODE_ENV } = env();
    cached = buildSecurityHeaders({ protocol: APP_PROTOCOL, storageOrigin: new URL(S3_ENDPOINT).origin, dev: NODE_ENV === "development" });
  }
  return cached;
};

export const applySecurityHeaders = (headers: Headers): void => {
  for (const [name, value] of Object.entries(securityHeaders())) headers.set(name, value);
};
