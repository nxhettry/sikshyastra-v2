import { Request, Response } from "express";
import type { ZodType } from "zod";

export const sendSuccess = <T>(res: Response, data: T, statusCode = 200) =>
  res.status(statusCode).json({ success: true, data });

export const sendError = (res: Response, message: string, statusCode = 500, error?: unknown) =>
  res.status(statusCode).json({ success: false, message, error: error ?? null });

/** Runs a handler, mapping a service error's statusCode (default 500) onto the response. */
export const respond = async <T>(res: Response, run: () => Promise<T>, statusCode = 200) => {
  try {
    return sendSuccess(res, await run(), statusCode);
  } catch (e: any) {
    return sendError(res, e?.message ?? "Something went wrong", e?.statusCode ?? 500);
  }
};

/** Parses the body with `schema`, answering 422 with the issues when it does not fit. */
export const parseBody = <T>(req: Request, res: Response, schema: ZodType<T>): T | null => {
  const parsed = schema.safeParse(req.body);
  if (parsed.success) return parsed.data;
  sendError(res, parsed.error.issues[0]?.message ?? "Validation failed", 422, parsed.error.issues);
  return null;
};

export const param = (req: Request, name: string) => String(req.params[name] ?? "");

export const queryString = (req: Request, name: string) =>
  typeof req.query[name] === "string" ? (req.query[name] as string) : undefined;
