import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  guardianFiltersSchema,
  guardianIdParamSchema,
  guardianInputSchema,
  guardianUpdateSchema,
  tokenPayloadSchema,
} from "./guardian.dto";
import { ServiceError, guardianService } from "./guardian.service";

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

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));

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

  return {
    success: true as const,
    payload: parsed.data,
  };
};

const hasAnyPermission = (
  req: Request,
  requiredPermissions: string[]
):
  | {
      success: true;
      userId: string;
      role: string;
      permissions: string[];
    }
  | {
      success: false;
      statusCode: number;
      message: string;
    } => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) {
    return auth;
  }

  if (auth.payload.role === "principal") {
    return {
      success: true,
      userId: auth.payload.userId,
      role: auth.payload.role,
      permissions: auth.payload.permissions || [],
    };
  }

  const permissions = auth.payload.permissions || [];
  if (!requiredPermissions.some((permission) => permissions.includes(permission))) {
    return {
      success: false,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }

  return {
    success: true,
    userId: auth.payload.userId,
    role: auth.payload.role,
    permissions,
  };
};

const handleError = (
  res: Response,
  error: unknown,
  fallbackMessage: string
) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

class GuardianController {
  async listGuardians(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = guardianFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await guardianService.listGuardians(parsed.data);
      return sendSuccess(res, result, "Guardians fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch guardians");
    }
  }

  async getGuardian(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = guardianIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const guardian = await guardianService.getGuardian(parsed.data.guardianId);
      return sendSuccess(res, guardian, "Guardian fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch guardian");
    }
  }

  async createGuardian(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = guardianInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const guardian = await guardianService.createGuardian(parsed.data);
      return sendSuccess(res, guardian, "Guardian created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create guardian");
    }
  }

  async updateGuardian(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = guardianIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(params.error.issues));
    }

    const parsed = guardianUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const guardian = await guardianService.updateGuardian(params.data.guardianId, parsed.data);
      return sendSuccess(res, guardian, "Guardian updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update guardian");
    }
  }

  async deleteGuardian(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = guardianIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(params.error.issues));
    }

    try {
      const result = await guardianService.deleteGuardian(params.data.guardianId);
      return sendSuccess(res, result, "Guardian deleted successfully");
    } catch (error) {
      return handleError(res, error, "Failed to delete guardian");
    }
  }

  async getMyLinkedStudents(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    try {
      const result = await guardianService.getLinkedStudentsForUser(auth.payload.userId);
      return sendSuccess(res, result, "Linked students fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch linked students");
    }
  }

  async getChildAttendance(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    const studentUserId = String(req.params.studentUserId || "").trim();
    if (!studentUserId) return sendError(res, "studentUserId is required", 400);
    try {
      const result = await guardianService.getChildDataForGuardian(
        auth.payload.userId,
        studentUserId,
        "attendance",
        req.query,
      );
      return sendSuccess(res, result, "Child attendance fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch child attendance");
    }
  }

  async getChildAccount(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    const studentUserId = String(req.params.studentUserId || "").trim();
    if (!studentUserId) return sendError(res, "studentUserId is required", 400);
    try {
      const result = await guardianService.getChildDataForGuardian(
        auth.payload.userId,
        studentUserId,
        "account",
        req.query,
      );
      return sendSuccess(res, result, "Child account fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch child account");
    }
  }

  async getChildResults(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    const studentUserId = String(req.params.studentUserId || "").trim();
    if (!studentUserId) return sendError(res, "studentUserId is required", 400);
    try {
      const result = await guardianService.getChildDataForGuardian(
        auth.payload.userId,
        studentUserId,
        "results",
        req.query,
      );
      return sendSuccess(res, result, "Child results fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch child results");
    }
  }

  async getChildHomework(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    const studentUserId = String(req.params.studentUserId || "").trim();
    if (!studentUserId) return sendError(res, "studentUserId is required", 400);
    try {
      const result = await guardianService.getChildDataForGuardian(
        auth.payload.userId,
        studentUserId,
        "homework",
        req.query,
      );
      return sendSuccess(res, result, "Child homework fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch child homework");
    }
  }
  async getChildCourses(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (auth.payload.role !== "parent") {
      return sendError(res, "This endpoint is for parent roles only", 403);
    }
    const studentUserId = String(req.params.studentUserId || "").trim();
    if (!studentUserId) return sendError(res, "studentUserId is required", 400);
    try {
      const result = await guardianService.getChildDataForGuardian(
        auth.payload.userId,
        studentUserId,
        "courses",
        req.query,
      );
      return sendSuccess(res, result, "Child course progress fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch child course progress");
    }
  }
}

export const guardianController = new GuardianController();
