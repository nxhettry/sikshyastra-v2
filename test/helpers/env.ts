import { resetEnvCache } from "@/lib/server/core/env";

const key = Buffer.alloc(32, 7).toString("base64");

export const TEST_ENV = {
  APP_DOMAIN: "sikshyastra.test",
  APP_PROTOCOL: "https",
  SESSION_SECRET: key,
  ENCRYPTION_KEY: key,
  S3_ENDPOINT: "http://localhost:8333",
  S3_BUCKET: "sikshyastra-test",
  S3_ACCESS_KEY_ID: "dev",
  S3_SECRET_ACCESS_KEY: "dev-secret",
  S3_FORCE_PATH_STYLE: "true",
} as const;

/** Points `env()` at a known environment; DATABASE_URL comes from vitest (the test database). */
export const useTestEnv = (): void => {
  Object.assign(process.env, TEST_ENV);
  resetEnvCache();
};
