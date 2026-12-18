import "server-only";
import pino from "pino";

/** Structured JSON to stdout; Docker collects it. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info"),
  base: { app: "sikshyastra", version: process.env.APP_VERSION ?? "dev" },
  redact: {
    paths: [
      "*.password",
      "*.passwordHash",
      "*.token",
      "*.secret",
      "*.otp",
      "*.code",
      "req.headers.cookie",
      "req.headers.authorization",
      "req.headers['x-device-secret']",
    ],
    censor: "[redacted]",
  },
});

export type Logger = typeof logger;
