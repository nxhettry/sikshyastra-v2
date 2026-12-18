import "server-only";
import { z } from "zod";

const base64Bytes = (min: number, exact = false) =>
  z.string().refine(
    (v) => {
      const length = Buffer.from(v, "base64").length;
      return exact ? length === min : length >= min;
    },
    { message: exact ? `must be exactly ${min} bytes, base64` : `must be at least ${min} bytes, base64` },
  );

/** `.env` files write unset values as `KEY=""`; treat those as absent. */
const unsetIfEmpty = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema);

const optionalString = unsetIfEmpty(z.string().optional());

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: unsetIfEmpty(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional()),
  /** Set by the image build; reported by /api/healthz. */
  APP_VERSION: z.string().default("dev"),

  /** Schools live on `<slug>.APP_DOMAIN`, the platform on `console.APP_DOMAIN`. */
  APP_DOMAIN: z.string().regex(/^[a-z0-9.-]+(:\d+)?$/, "must be a bare host, e.g. sikshyastra.com or lvh.me:3000"),
  /** `https` in production; `http` for local hosts like lvh.me. */
  APP_PROTOCOL: z.enum(["http", "https"]).default("https"),

  DATABASE_URL: z.url(),

  SESSION_SECRET: base64Bytes(32),
  /** AES-256-GCM key for TOTP secrets and device secrets. */
  ENCRYPTION_KEY: base64Bytes(32, true),

  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  /** Path-style addressing: local SeaweedFS needs it, R2 accepts either. */
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  /** Jobs the worker runs at once. */
  JOB_CONCURRENCY: unsetIfEmpty(z.coerce.number().int().min(1).max(32).default(4)),

  SENTRY_DSN: optionalString,
});

export type Env = z.infer<typeof envSchema>;

export const parseEnv = (source: Record<string, string | undefined>): Env => {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment:\n${issues}`);
  }
  return parsed.data;
};

let cached: Env | undefined;

/**
 * Validated server environment, parsed on first use rather than at import so `next build`
 * needs no secrets and a missing variable fails the first request loudly.
 */
export const env = (): Env => (cached ??= parseEnv(process.env));

export const resetEnvCache = (): void => {
  cached = undefined;
};
