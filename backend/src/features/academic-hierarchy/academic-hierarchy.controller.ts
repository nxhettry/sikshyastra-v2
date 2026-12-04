import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  hierarchyDiffRequestSchema,
  resolveMissingHierarchySchema,
  tokenPayloadSchema,
} from "./academic-hierarchy.dto";
import { ServiceError, academicHierarchyService } from "./academic-hierarchy.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["dashboard:view", "students:view_basic", "classes:manage", "users:manage"],
  viceprincipal: ["dashboard:view", "students:view_basic", "classes:manage"],
  coordinator: ["dashboard:view", "students:view_basic", "classes:manage"],
  teacher: ["dashboard:view"],
  student: ["dashboard:view"],
  parent: ["dashboard:view"],
  accountant: ["dashboard:view"],
  librarian: ["dashboard:view"],
};

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;
  const cookies = rawCookie.split(";");
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }
  return null;
};

const getAuthenticatedPayload = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false as const, statusCode: 401, message: "Authentication required" };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return { success: false as const, statusCode: 500, message: "JWT_SECRET is not defined" };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }

  return { success: true as const, payload: parsed.data };
};

const hasAnyPermission = (
  role: string,
  permissionsFromToken: string[] | undefined,
  requiredPermissions: string[],
) => {
  if (role === "principal") return true;
  const effective =
    permissionsFromToken && permissionsFromToken.length > 0
      ? permissionsFromToken
      : defaultRolePermissions[role] || [];
  if (effective.includes("*")) return true;
  return requiredPermissions.some((permission) => effective.includes(permission));
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class AcademicHierarchyController {
  async diffMissingHierarchy(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "users:manage",
      "classes:manage",
    ]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);

    const parsed = hierarchyDiffRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await academicHierarchyService.diffMissingHierarchy(parsed.data.rows);
      return sendSuccess(res, result, "Hierarchy diff computed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to compute the missing hierarchy");
    }
  }

  async resolveMissingHierarchy(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "classes:manage",
    ]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);

    const parsed = resolveMissingHierarchySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    // Preserve the existing "only the principal can create an academic year"
    // rule (academic-year.controller.ts) — a bulk import cannot be used to
    // bypass it just because the caller also holds classes:manage.
    if (parsed.data.academicYears.length > 0 && auth.payload.role !== "principal") {
      const names = parsed.data.academicYears.map((y) => y.title).join(", ");
      return sendError(
        res,
        `Only the principal can create a new academic year (missing: ${names}). Ask a principal to create it, or fix the academic year name in your file.`,
        403,
      );
    }

    try {
      const result = await academicHierarchyService.resolveMissingHierarchy(
        parsed.data,
        auth.payload.userId,
      );
      return sendSuccess(res, result, "Hierarchy resolved");
    } catch (error) {
      return handleServiceError(res, error, "Failed to create the missing hierarchy");
    }
  }
}

export const academicHierarchyController = new AcademicHierarchyController();
