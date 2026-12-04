import { Response } from "express";
import { ZodIssue } from "zod";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

export const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

export const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) =>
  res.status(statusCode).json({ success: false, message, error: errors, data: null });

export const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));

export const sendValidationError = (res: Response, issues: ZodIssue[]) =>
  sendError(res, issues[0]?.message ?? "Validation failed", 400, mapZodErrors(issues));

export const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError?.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  console.error(fallbackMessage, error);
  return sendError(res, fallbackMessage, 500);
};
