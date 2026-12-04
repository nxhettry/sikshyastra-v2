/**
 * HTTP surface for the student dharauti (security deposit) sub-ledger.
 *
 * Auth/permission helpers are intentionally re-imported from accounting.dto
 * via accounting.service rather than duplicated — same JWT/cookie story as
 * the rest of the accounting feature (see monthly-billing.controller.ts).
 */

import { Request, Response } from "express";
import jwt from "jsonwebtoken";

import { tokenPayloadSchema } from "./accounting.dto";
import { accountingService } from "./accounting.service";
import { dharautiService } from "./dharauti.service";
import {
  depositDharautiSchema,
  dharautiReportQuerySchema,
  forfeitDharautiSchema,
  refundDharautiSchema,
  settleDharautiSchema,
  voidDharautiSchema,
} from "./dharauti.dto";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown
) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodIssues = (issues: { path: PropertyKey[]; message: string }[]) =>
  issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;

  for (const cookie of rawCookie.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

const enforcePermissions = (
  req: Request,
  requiredPermissions: string[]
):
  | { success: true; userId: string }
  | { success: false; statusCode: number; message: string } => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false, statusCode: 401, message: "Authentication required" };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return { success: false, statusCode: 500, message: "JWT_SECRET is not defined" };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return { success: false, statusCode: 401, message: "Invalid or expired token" };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return { success: false, statusCode: 401, message: "Invalid or expired token" };
  }

  const permissions = accountingService.getPermissionsForRole(
    parsed.data.role,
    parsed.data.permissions
  );
  const allowed = accountingService.hasAnyPermission(
    parsed.data.role,
    permissions,
    requiredPermissions
  );
  if (!allowed) {
    return {
      success: false,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }

  return { success: true, userId: parsed.data.userId };
};

type ServiceError = Error & { statusCode?: number; details?: unknown };

const handleError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  console.error(`[dharauti] ${fallbackMessage}:`, error);
  return sendError(res, fallbackMessage, 500);
};

class DharautiController {
  async getStudentSummary(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:view"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const studentUserId = String(req.params.studentUserId || "");
    if (!studentUserId) return sendError(res, "Invalid student id", 400);

    try {
      const result = await dharautiService.getStudentSummary(studentUserId);
      return sendSuccess(res, result);
    } catch (error) {
      return handleError(res, error, "Failed to load dharauti summary");
    }
  }

  async deposit(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = depositDharautiSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.deposit(parsed.data, auth.userId);
      return sendSuccess(res, result, "Dharauti deposit recorded", 201);
    } catch (error) {
      return handleError(res, error, "Failed to record dharauti deposit");
    }
  }

  async settleAgainstDues(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = settleDharautiSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.settleAgainstDues(parsed.data, auth.userId);
      return sendSuccess(res, result, "Dharauti settled against dues");
    } catch (error) {
      return handleError(res, error, "Failed to settle dharauti against dues");
    }
  }

  async forfeit(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = forfeitDharautiSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.forfeit(parsed.data, auth.userId);
      return sendSuccess(res, result, "Dharauti forfeited");
    } catch (error) {
      return handleError(res, error, "Failed to forfeit dharauti");
    }
  }

  async refund(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = refundDharautiSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.refund(parsed.data, auth.userId);
      return sendSuccess(res, result, "Dharauti refunded");
    } catch (error) {
      return handleError(res, error, "Failed to refund dharauti");
    }
  }

  async voidDeposit(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:void"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const transactionId = String(req.params.transactionId || "");
    if (!transactionId) return sendError(res, "Invalid transaction id", 400);

    const parsed = voidDharautiSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.voidDeposit(
        transactionId,
        auth.userId,
        parsed.data.reason,
      );
      return sendSuccess(res, result, "Dharauti deposit voided");
    } catch (error) {
      return handleError(res, error, "Failed to void dharauti deposit");
    }
  }

  async getClassBatchReport(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:dharauti:view"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = dharautiReportQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodIssues(parsed.error.issues));
    }

    try {
      const result = await dharautiService.getClassBatchReport(parsed.data);
      return sendSuccess(res, result);
    } catch (error) {
      return handleError(res, error, "Failed to load dharauti report");
    }
  }
}

export const dharautiController = new DharautiController();
