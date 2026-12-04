import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createLogbookSchema,
  listLogbooksQuerySchema,
  logbookAnalyticsQuerySchema,
  logbookIdSchema,
  tokenPayloadSchema,
  updateLogbookSchema,
} from "./logbook.dto";
import { ServiceError, logbookService } from "./logbook.service";
import { logbookAnalyticsService } from "./logbook-analytics.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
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
  errors?: unknown
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: errors,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }));
};

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;

  if (!rawCookie) {
    return null;
  }

  const cookies = rawCookie.split(";");

  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) {
      continue;
    }

    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

const getAuthenticatedPayload = (req: Request) => {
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

  let verifiedPayload: unknown;
  try {
    verifiedPayload = jwt.verify(token, jwtSecret);
  } catch {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  const payload = tokenPayloadSchema.safeParse(verifiedPayload);
  if (!payload.success) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  return {
    success: true as const,
    payload: payload.data,
  };
};

const parseLogbookId = (req: Request) => {
  const idParam = req.params.id;
  const id = Array.isArray(idParam) ? idParam[0] : idParam;

  if (!id) {
    return {
      success: false as const,
      statusCode: 400,
      message: "Logbook ID is required",
    };
  }

  const parsed = logbookIdSchema.safeParse(id);
  if (!parsed.success) {
    return {
      success: false as const,
      statusCode: 400,
      message: "Invalid logbook ID format",
    };
  }

  return {
    success: true as const,
    id,
  };
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

class LogbookController {
  async createLogbook(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = createLogbookSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const logbookResponse = await logbookService.createLogbook({
        ...validationResult.data,
        teacherId: auth.payload.userId,
      });

      return sendSuccess(res, logbookResponse, "Logbook entry created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create logbook entry");
    }
  }

  async getLogbooks(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = listLogbooksQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = logbookService.normalizeFilters(validationResult.data);
      const result = await logbookService.getLogbooks(filters);
      return sendSuccess(res, result, "Logbooks fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch logbooks");
    }
  }

  async getMyLogbooks(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = listLogbooksQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = logbookService.normalizeFilters(validationResult.data);
      filters.teacherId = auth.payload.userId;

      const result = await logbookService.getLogbooks(filters);
      return sendSuccess(res, result, "Your logbooks fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch your logbooks");
    }
  }

  async getAnalytics(req: Request, res: Response) {
    const validationResult = logbookAnalyticsQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const analytics = await logbookAnalyticsService.getAnalytics(validationResult.data);
      return sendSuccess(res, analytics, "Logbook analytics fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to build logbook analytics");
    }
  }

  async getLogbookById(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseLogbookId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const logbook = await logbookService.getLogbookById(parsedId.id);

      if (!logbook) {
        return sendError(res, "Logbook not found", 404);
      }

      return sendSuccess(res, logbook, "Logbook fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch logbook");
    }
  }

  async updateLogbook(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseLogbookId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    const validationResult = updateLogbookSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const updatedLogbook = await logbookService.updateLogbook(parsedId.id, validationResult.data);
      return sendSuccess(res, updatedLogbook, "Logbook updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update logbook");
    }
  }

  async deleteLogbook(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseLogbookId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      await logbookService.deleteLogbook(parsedId.id);
      return sendSuccess(res, null, "Logbook deleted successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete logbook");
    }
  }
}

export const logbookController = new LogbookController();
