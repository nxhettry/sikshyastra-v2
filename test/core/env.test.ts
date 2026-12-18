import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/server/core/env";

const key = Buffer.alloc(32, 7).toString("base64");

const valid = {
  APP_DOMAIN: "sikshyastra.com",
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  SESSION_SECRET: key,
  ENCRYPTION_KEY: key,
  S3_ENDPOINT: "https://example.r2.cloudflarestorage.com",
  S3_BUCKET: "sikshyastra-prod",
  S3_ACCESS_KEY_ID: "id",
  S3_SECRET_ACCESS_KEY: "secret",
};

describe("parseEnv", () => {
  it("accepts a complete environment and applies defaults", () => {
    const env = parseEnv(valid);
    expect(env.NODE_ENV).toBe("development");
    expect(env.APP_PROTOCOL).toBe("https");
    expect(env.S3_REGION).toBe("auto");
    expect(env.S3_FORCE_PATH_STYLE).toBe(false);
    expect(env.SENTRY_DSN).toBeUndefined();
  });

  it("treats empty values as unset", () => {
    expect(parseEnv({ ...valid, LOG_LEVEL: "", SENTRY_DSN: "" })).toMatchObject({ LOG_LEVEL: undefined, SENTRY_DSN: undefined });
  });

  it("accepts a local host with a port", () => {
    expect(parseEnv({ ...valid, APP_DOMAIN: "lvh.me:3000", S3_FORCE_PATH_STYLE: "true" })).toMatchObject({
      APP_DOMAIN: "lvh.me:3000",
      S3_FORCE_PATH_STYLE: true,
    });
  });

  it("names every invalid variable", () => {
    const run = () =>
      parseEnv({ ...valid, APP_DOMAIN: "https://sikshyastra.com", ENCRYPTION_KEY: Buffer.alloc(16).toString("base64"), DATABASE_URL: undefined });
    expect(run).toThrow(/APP_DOMAIN/);
    expect(run).toThrow(/ENCRYPTION_KEY: must be exactly 32 bytes/);
    expect(run).toThrow(/DATABASE_URL/);
  });
});
