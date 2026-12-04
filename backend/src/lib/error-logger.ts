import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "crypto";

type JsonRecord = Record<string, unknown>;

const MAX_LOG_LENGTH = 4000;

const redactValue = (key: string, value: unknown): unknown => {
  const normalizedKey = key.toLowerCase();

  if (
    normalizedKey.includes("password") ||
    normalizedKey.includes("token") ||
    normalizedKey.includes("secret") ||
    normalizedKey.includes("cookie")
  ) {
    return "[REDACTED]";
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForLog(item));
  }

  if (value && typeof value === "object") {
    return sanitizeForLog(value);
  }

  return value;
};

const sanitizeForLog = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForLog(item));
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value as JsonRecord).map(([key, entryValue]) => [
      key,
      redactValue(key, entryValue),
    ])
  );
};

const stringifyForLog = (value: unknown) => {
  if (value === undefined) {
    return undefined;
  }

  try {
    const serialized = JSON.stringify(sanitizeForLog(value));
    if (!serialized) {
      return serialized;
    }

    return serialized.length > MAX_LOG_LENGTH
      ? `${serialized.slice(0, MAX_LOG_LENGTH)}...<truncated>`
      : serialized;
  } catch {
    return "[Unserializable log payload]";
  }
};

const serializeError = (error: unknown) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    message: stringifyForLog(error) || "Unknown error",
  };
};

export const logServerError = (
  scope: string,
  error: unknown,
  metadata?: Record<string, unknown>
) => {
  const sanitizedMetadata = metadata
    ? (sanitizeForLog(metadata) as Record<string, unknown>)
    : {};

  console.error(
    `[SERVER_ERROR] ${scope}`,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        ...serializeError(error),
        ...sanitizedMetadata,
      },
      null,
      2
    )
  );
};

export const requestErrorLogger = (req: Request, res: Response, next: NextFunction) => {
  const startedAt = Date.now();
  const requestId = randomUUID();
  let responseBody: unknown;

  res.locals.requestId = requestId;

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    responseBody = body;
    return originalJson(body);
  }) as Response["json"];

  res.on("finish", () => {
    if (res.statusCode < 400) {
      return;
    }

    const logMethod = res.statusCode >= 500 ? console.error : console.warn;
    logMethod(
      `[API_${res.statusCode >= 500 ? "ERROR" : "WARN"}]`,
      JSON.stringify(
        {
          at: new Date().toISOString(),
          requestId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
          query: sanitizeForLog(req.query),
          body: sanitizeForLog(req.body),
          response: sanitizeForLog(responseBody),
        },
        null,
        2
      )
    );
  });

  next();
};

export const expressErrorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logServerError("express", err, {
    requestId: res.locals.requestId,
    method: req.method,
    path: req.originalUrl,
    query: req.query,
    body: req.body,
  });

  if (res.headersSent) {
    next(err);
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
    error:
      process.env.NODE_ENV === "development"
        ? serializeError(err)
        : { message: "Internal server error" },
    data: null,
  });
};
