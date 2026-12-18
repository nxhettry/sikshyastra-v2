import "server-only";

/**
 * Codes the API returns as `{ error: { code, message, details?, requestId } }`.
 * Keep them stable: the UI switches on them (CONFLICT → "changed by someone else, reload").
 */
export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "MODULE_DISABLED"
  | "READ_ONLY"
  | "SUSPENDED"
  | "MAINTENANCE"
  | "NOT_FOUND"
  | "CONFLICT"
  | "IDEMPOTENCY_MISMATCH"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "LOCKED"
  | "UNAVAILABLE"
  | "INTERNAL";

export const ERROR_STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  MODULE_DISABLED: 403,
  READ_ONLY: 403,
  SUSPENDED: 403,
  MAINTENANCE: 503,
  NOT_FOUND: 404,
  CONFLICT: 409,
  IDEMPOTENCY_MISMATCH: 422,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  LOCKED: 423,
  UNAVAILABLE: 503,
  INTERNAL: 500,
};

interface AppErrorOptions {
  details?: unknown;
  headers?: Record<string, string>;
  cause?: unknown;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;
  readonly headers?: Record<string, string>;

  constructor(code: ErrorCode, message: string, { details, headers, cause }: AppErrorOptions = {}) {
    super(message, { cause });
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.details = details;
    this.headers = headers;
  }
}

export const badRequest = (message: string, details?: unknown) => new AppError("BAD_REQUEST", message, { details });
/** A well-formed request the business rules refuse; shown like a field error. */
export const invalid = (message: string, details?: unknown) => new AppError("VALIDATION", message, { details });
export const unauthenticated = (message = "Sign in required") => new AppError("UNAUTHENTICATED", message);
export const forbidden = (message = "You do not have access to this action") => new AppError("FORBIDDEN", message);
export const moduleDisabled = (module: string) =>
  new AppError("MODULE_DISABLED", "This feature is not enabled for your school", { details: { module } });
export const readOnly = (reason: string) =>
  new AppError("READ_ONLY", "Your school is in read-only mode", { details: { reason } });
export const suspended = () => new AppError("SUSPENDED", "This school's account is suspended");
export const MAINTENANCE_RETRY_AFTER_S = 300;
export const maintenance = (message: string | null) =>
  new AppError("MAINTENANCE", "Sikshyastra is under maintenance. Please try again shortly.", {
    details: message ? { message } : undefined,
    headers: { "Retry-After": String(MAINTENANCE_RETRY_AFTER_S) },
  });
export const notFound = (message = "Not found") => new AppError("NOT_FOUND", message);
export const conflict = (message: string, details?: unknown) => new AppError("CONFLICT", message, { details });
export const payloadTooLarge = (maxBytes: number) =>
  new AppError("PAYLOAD_TOO_LARGE", "Request is too large", { details: { maxBytes } });
export const rateLimited = (retryAfterSeconds: number) =>
  new AppError("RATE_LIMITED", "Too many attempts. Try again later.", {
    headers: { "Retry-After": String(retryAfterSeconds) },
  });
export const locked = (retryAfterSeconds: number, message = "Locked after too many failed attempts. Try again later.") =>
  new AppError("LOCKED", message, { headers: { "Retry-After": String(retryAfterSeconds) } });
/** A dependency (SMS gateway, storage) is down or not configured. */
export const unavailable = (message: string, cause?: unknown) => new AppError("UNAVAILABLE", message, { cause });
