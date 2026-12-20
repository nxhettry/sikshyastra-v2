import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "@/lib/server/core/security-headers";

describe("security headers", () => {
  const prod = buildSecurityHeaders({ protocol: "https", storageOrigin: "https://files.example.com", dev: false });

  it("forbids framing and locks the CSP to this origin plus storage", () => {
    const csp = prod["content-security-policy"];
    expect(prod["x-frame-options"]).toBe("DENY");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("connect-src 'self' https://files.example.com");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("sends HSTS only over https and eval only in development", () => {
    expect(prod["strict-transport-security"]).toMatch(/^max-age=\d+/);
    const dev = buildSecurityHeaders({ protocol: "http", storageOrigin: "http://localhost:8333", dev: true });
    expect(dev["strict-transport-security"]).toBeUndefined();
    expect(dev["content-security-policy"]).toContain("'unsafe-eval'");
    expect(dev["content-security-policy"]).not.toContain("upgrade-insecure-requests");
  });
});
