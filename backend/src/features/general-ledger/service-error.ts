// Shared HTTP-aware error type used across every general-ledger/inventory/
// vendor/purchase-bill service. Lives in its own module (rather than
// general-ledger.service.ts, which re-exports it for backward compatibility)
// so feature files can depend on it without risking a circular import back
// into general-ledger.service.ts.
export type ServiceError = Error & { statusCode?: number; details?: unknown };

export const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown,
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};
