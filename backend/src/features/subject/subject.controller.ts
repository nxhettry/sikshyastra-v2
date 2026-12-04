import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  bulkSubjectSchema,
  subjectQuerySchema,
  subjectSchema,
  tokenPayloadSchema,
  updateSubjectSchema,
} from "./subject.dto";
import { ServiceError, subjectService } from "./subject.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["subjects:manage", "syllabus:view"],
  viceprincipal: ["subjects:manage", "syllabus:view"],
  coordinator: ["subjects:manage", "syllabus:view"],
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

class SubjectController {
  async createSubject(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = subjectSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const subjectResponse = await subjectService.createSubject(validationResult.data);
      return sendSuccess(res, subjectResponse, "Subject created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create subject");
    }
  }

  async bulkCreateSubjects(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = bulkSubjectSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const { classId, subjects } = validationResult.data;
      const result = await subjectService.createSubjectsBulk(classId, subjects);
      const message =
        result.failedCount === 0
          ? `${result.createdCount} subject(s) created successfully`
          : `${result.createdCount} created, ${result.failedCount} skipped`;
      return sendSuccess(res, result, message, 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create subjects");
    }
  }

  async getSubjects(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
      "syllabus:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = subjectQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = subjectService.normalizeFilters(validationResult.data);
      const result = await subjectService.getSubjects(filters);
      return sendSuccess(res, result, "Subjects fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch subjects");
    }
  }

  async getSubjectById(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
      "syllabus:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    try {
      const subjectIdParam = req.params.subjectId;
      const subjectId = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;
      if (!subjectId) {
        return sendError(res, "Subject ID is required", 400);
      }

      const subject = await subjectService.getSubjectById(subjectId);
      return sendSuccess(res, subject, "Subject fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch subject");
    }
  }

  async updateSubject(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = updateSubjectSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const subjectIdParam = req.params.subjectId;
      const subjectId = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;
      if (!subjectId) {
        return sendError(res, "Subject ID is required", 400);
      }

      const updatedSubject = await subjectService.updateSubject(subjectId, validationResult.data);
      return sendSuccess(res, updatedSubject, "Subject updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update subject");
    }
  }

  async deleteSubject(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "subjects:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    try {
      const subjectIdParam = req.params.subjectId;
      const subjectId = Array.isArray(subjectIdParam) ? subjectIdParam[0] : subjectIdParam;
      if (!subjectId) {
        return sendError(res, "Subject ID is required", 400);
      }

      const permanent = String(req.query.permanent || "false") === "true";

      const result = permanent
        ? await subjectService.permanentlyDeleteSubject(subjectId)
        : await subjectService.deleteSubject(subjectId);

      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete subject");
    }
  }
}

export const subjectController = new SubjectController();