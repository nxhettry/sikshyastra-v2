import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createClassSchema,
  createManyClassesSchema,
  listClassesQuerySchema,
  tokenPayloadSchema,
  updateClassSchema,
} from "./class.dto";
import { ServiceError, classService } from "./class.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["classes:manage", "syllabus:view"],
  viceprincipal: ["classes:manage", "syllabus:view"],
  coordinator: ["classes:manage", "syllabus:view"],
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

class ClassController {
  async createClass(req: Request, res: Response) {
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

    const validationResult = createClassSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const classResponse = await classService.createClass(validationResult.data);
      return sendSuccess(res, classResponse, "Class created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create class");
    }
  }

  async createManyClasses(req: Request, res: Response) {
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

    const validationResult = createManyClassesSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const result = await classService.createManyClasses(validationResult.data);
      return sendSuccess(res, result, `${result.count} ${result.count === 1 ? "class" : "classes"} created successfully`, 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create classes");
    }
  }

  async getClasses(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "classes:manage",
      "syllabus:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listClassesQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = classService.normalizeFilters(validationResult.data);
      const result = await classService.getClasses(filters);
      return sendSuccess(res, result, "Classes fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch classes");
    }
  }

  async getClassById(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "classes:manage",
      "syllabus:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const classIdParam = req.params.classId;
    const classId = Array.isArray(classIdParam) ? classIdParam[0] : classIdParam;

    if (!classId) {
      return sendError(res, "classId query parameter is required", 400);
    }

    try {
      const classData = await classService.getClassById(classId);
      return sendSuccess(res, classData, "Class fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch class");
    }
  }

  async updateClass(req: Request, res: Response) {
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

    const classIdParam = req.params.classId;
    const classId = Array.isArray(classIdParam) ? classIdParam[0] : classIdParam;

    if (!classId) {
      return sendError(res, "classId query parameter is required", 400);
    }

    const validationResult = updateClassSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const updatedClass = await classService.updateClass(classId, validationResult.data);
      return sendSuccess(res, updatedClass, "Class updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update class");
    }
  }

  async deleteClass(req: Request, res: Response) {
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

    const classIdParam = req.params.classId;
    const classId = Array.isArray(classIdParam) ? classIdParam[0] : classIdParam;

    if (!classId) {
      return sendError(res, "classId query parameter is required", 400);
    }

    try {
      const permanent = String(req.query.permanent || "false") === "true";

      const result = permanent
        ? await classService.permanentlyDeleteClass(classId)
        : await classService.deleteClass(classId);

      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete class");
    }
  }
}

export const classController = new ClassController();
