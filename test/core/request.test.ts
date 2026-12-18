import { describe, expect, it } from "vitest";
import { clientIp, requestMeta } from "@/lib/server/core/request";

describe("clientIp", () => {
  it("takes the first forwarded address, then x-real-ip, and drops non-IPs", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "27.34.1.2, 10.0.0.1" }))).toBe("27.34.1.2");
    expect(clientIp(new Headers({ "x-forwarded-for": "garbage", "x-real-ip": "2400:1a00::1" }))).toBe("2400:1a00::1");
    expect(clientIp(new Headers())).toBeNull();
  });

  it("truncates long user agents", () => {
    const req = new Request("https://x.test", { headers: { "user-agent": "a".repeat(600) } });
    expect(requestMeta(req, "r1").userAgent).toHaveLength(512);
  });
});
