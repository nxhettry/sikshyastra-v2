import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  academicYearCreationSchema,
  academicYearFiltersSchema,
  academicYearIdParamSchema,
  academicYearUpdateSchema,
  tokenPayloadSchema,
} from "./academic-year.dto";
import { ServiceError, academicYearService } from "./academic-year.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["dashboard:view", "students:view_basic", "classes:manage"],
  viceprincipal: ["dashboard:view", "students:view_basic", "classes:manage"],
  coordinator: ["dashboard:view", "students:view_basic", "classes:manage"],
  teacher: ["dashboard:view"],
  student: ["dashboard:view"],
  parent: ["dashboard:view"],
  accountant: ["dashboard:view"],
  librarian: ["dashboard:view"],
};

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

const hasAnyPermission = (
  role: string,
  permissionsFromToken: string[] | undefined,
  requiredPermissions: string[]
) => {
  if (role === "principal") {
    return true;
  }

  const effectivePermissions =
    permissionsFromToken && permissionsFromToken.length > 0
      ? permissionsFromToken
      : defaultRolePermissions[role] || [];

  if (effectivePermissions.includes("*")) {
    return true;
  }

  return requiredPermissions.some((permission) =>
    effectivePermissions.includes(permission)
  );
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

class AcademicYearController {
  async createAcademicYear(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "classes:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    if (auth.payload.role !== "principal") {
      return sendError(res, "Only the principal can create an academic year", 403);
    }

    const validationResult = academicYearCreationSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const academicYearResponse = await academicYearService.createAcademicYear(
        validationResult.data,
        auth.payload.userId
      );
      return sendSuccess(res, academicYearResponse, "Academic year created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create academic year");
    }
  }

  async updateAcademicYear(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, ["classes:manage"]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);
    if (auth.payload.role !== "principal") return sendError(res, "Only the principal can update an academic year", 403);

    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params as any).id || (req.params as any).academicYearId;
    if (!id) return sendError(res, "Academic year id is required", 400);

    const parsed = academicYearUpdateSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));

    try {
      const result = await academicYearService.updateAcademicYear(id, parsed.data, auth.payload.userId);
      return sendSuccess(res, result, "Academic year updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update academic year");
    }
  }

  async deleteAcademicYear(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, ["classes:manage"]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);
    if (auth.payload.role !== "principal") return sendError(res, "Only the principal can delete an academic year", 403);

    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params as any).id || (req.params as any).academicYearId;
    if (!id) return sendError(res, "Academic year id is required", 400);

    try {
      const result = await academicYearService.deleteAcademicYear(id);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete academic year");
    }
  }

  async getAcademicYears(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "dashboard:view",
      "students:view_basic",
      "classes:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const parsedFilters = {
      status:
        (typeof req.query.status === "string" ? req.query.status : undefined) || "all",
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      isDefault:
        typeof req.query.isDefault === "string"
          ? req.query.isDefault === "true"
          : undefined,
      admissionOpen:
        typeof req.query.admissionOpen === "string"
          ? req.query.admissionOpen === "true"
          : undefined,
    };

    const validationResult = academicYearFiltersSchema.safeParse(parsedFilters);

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const result = await academicYearService.getAcademicYears(validationResult.data);
      return sendSuccess(res, result, "Academic years fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch academic years");
    }
  }
}

export const academicYearController = new AcademicYearController();
