import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createExpenseEntrySchema,
  listExpenseEntriesQuerySchema,
} from "./expense-entry.dto";
import { tokenPayloadSchema } from "./general-ledger.dto";
import { ServiceError } from "./service-error";
import { expenseEntryService } from "./expense-entry.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  error?: unknown,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));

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

const VIEW_PERMISSIONS = ["finance:manage", "fees:manage", "ledger:manage"];
const WRITE_PERMISSIONS = ["finance:manage"];

const getAuthenticatedUser = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Authentication required",
    };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return {
      success: false as const,
      statusCode: 500,
      message: "JWT_SECRET is not defined",
    };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  return { success: true as const, payload: parsed.data };
};

const enforcePermissions = (req: Request, required: string[]) => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) return auth;

  const { role, permissions = [] } = auth.payload;
  if (role === "principal" || role === "admin") {
    return { success: true as const, payload: auth.payload };
  }
  const allowed = required.some((p) => permissions.includes(p));
  if (!allowed) {
    return {
      success: false as const,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }
  return { success: true as const, payload: auth.payload };
};

const handleError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details,
    );
  }
  console.error("[expense-entry]", error);
  return sendError(res, fallbackMessage, 500);
};

class ExpenseEntryController {
  listExpenseEntries = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listExpenseEntriesQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const entries = await expenseEntryService.listExpenseEntries(parsed.data);
      return sendSuccess(res, entries);
    } catch (error) {
      return handleError(res, error, "Failed to list expense entries");
    }
  };

  getExpenseEntry = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const entry = await expenseEntryService.getExpenseEntry(id);
      return sendSuccess(res, entry);
    } catch (error) {
      return handleError(res, error, "Failed to fetch expense entry");
    }
  };

  createExpenseEntry = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = createExpenseEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const result = await expenseEntryService.createExpenseEntry(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, result, "Expense entry posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post expense entry");
    }
  };
}

export const expenseEntryController = new ExpenseEntryController();
