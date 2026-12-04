import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createSyllabusSchema,
  listSyllabiQuerySchema,
  tokenPayloadSchema,
  updateSyllabusSchema,
} from "./syllabus.dto";
import { ServiceError, syllabusService } from "./syllabus.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["syllabi:manage", "syllabus:view"],
  viceprincipal: ["syllabi:manage", "syllabus:view"],
  coordinator: ["syllabi:manage", "syllabus:view"],
  teacher: ["syllabus:view"],
  student: ["syllabus:view"],
  parent: ["syllabus:view"],
  accountant: [],
  librarian: [],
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

class SyllabusController {
  async createSyllabus(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "syllabi:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = createSyllabusSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const result = await syllabusService.createOrUpdateSyllabus(validationResult.data);
      return sendSuccess(res, { syllabus: result.syllabus }, result.message, result.statusCode);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create syllabus");
    }
  }

  async getSyllabi(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "syllabi:manage",
      "syllabus:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listSyllabiQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const result = await syllabusService.getSyllabi(validationResult.data);
      return sendSuccess(res, result, "Syllabi fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch syllabi");
    }
  }

  async updateSyllabus(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "syllabi:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const syllabusIdParam = req.params.syllabusId;
    const syllabusId = Array.isArray(syllabusIdParam)
      ? syllabusIdParam[0]
      : syllabusIdParam;

    if (!syllabusId) {
      return sendError(res, "Syllabus ID is required", 400);
    }

    const validationResult = updateSyllabusSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues)
      );
    }

    try {
      const updated = await syllabusService.updateSyllabus(
        syllabusId,
        validationResult.data
      );
      return sendSuccess(res, { syllabus: updated }, "Syllabus updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update syllabus");
    }
  }

  async deleteSyllabus(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "syllabi:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const syllabusIdParam = req.params.syllabusId;
    const syllabusId = Array.isArray(syllabusIdParam)
      ? syllabusIdParam[0]
      : syllabusIdParam;
    if (!syllabusId) {
      return sendError(res, "Syllabus ID is required", 400);
    }

    const permanent = String(req.query.permanent || "false") === "true";

    try {
      const result = await syllabusService.deleteSyllabus(syllabusId, permanent);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete syllabus");
    }
  }
}

export const syllabusController = new SyllabusController();
