import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createNoticeSchema,
  listNoticesQuerySchema,
  noticeIdSchema,
  tokenPayloadSchema,
  updateNoticeSchema,
} from "./notice.dto";
import { ServiceError, noticeService } from "./notice.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["notices:view", "notices:manage"],
  viceprincipal: ["notices:view", "notices:manage"],
  coordinator: ["notices:view", "notices:manage"],
  teacher: ["notices:view"],
  student: ["notices:view"],
  parent: ["notices:view"],
  accountant: ["notices:view", "notices:manage"],
  librarian: ["notices:view"],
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

const requirePermission = (
  req: Request,
  requiredPermissions: string[]
):
  | { success: true; userId: string; role: string; permissions: string[] | undefined }
  | { success: false; statusCode: number; message: string } => {
  const auth = getAuthenticatedPayload(req);

  if (!auth.success) {
    return {
      success: false,
      statusCode: auth.statusCode,
      message: auth.message,
    };
  }

  const allowed = hasAnyPermission(
    auth.payload.role,
    auth.payload.permissions,
    requiredPermissions
  );

  if (!allowed) {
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
    permissions: auth.payload.permissions,
  };
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

const parseNoticeId = (req: Request) => {
  const noticeIdParam = req.params.id;
  const noticeId = Array.isArray(noticeIdParam) ? noticeIdParam[0] : noticeIdParam;

  if (!noticeId) {
    return { success: false as const, message: "Notice ID is required", statusCode: 400 };
  }

  const validId = noticeIdSchema.safeParse(noticeId);
  if (!validId.success) {
    return { success: false as const, message: "Invalid notice ID format", statusCode: 400 };
  }

  return { success: true as const, noticeId };
};

class NoticeController {
  async getNotices(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:view", "notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const validationResult = listNoticesQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = noticeService.normalizeFilters(validationResult.data);
      const notices = await noticeService.getNotices(filters);
      return sendSuccess(res, notices, "Notices fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch notices");
    }
  }

  async createNotice(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const validationResult = createNoticeSchema.safeParse({
      ...req.body,
      createdBy: access.userId,
    });

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const noticeResponse = await noticeService.createNotice({
        ...validationResult.data,
        createdBy: access.userId,
      });

      return sendSuccess(res, noticeResponse, "Notice created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create notice entry");
    }
  }

  async getNoticeById(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:view", "notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const parsedId = parseNoticeId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const notice = await noticeService.getNoticeById(parsedId.noticeId);

      if (!notice) {
        return sendError(res, "Notice not found", 404);
      }

      return sendSuccess(res, notice, "Notice fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch notice");
    }
  }

  async updateNotice(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const parsedId = parseNoticeId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    const validationResult = updateNoticeSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const updatedNotice = await noticeService.updateNotice(parsedId.noticeId, validationResult.data);
      return sendSuccess(res, updatedNotice, "Notice updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update notice");
    }
  }

  async deleteNotice(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const parsedId = parseNoticeId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const permanent = String(req.query.permanent || "false") === "true";

      const result = permanent
        ? await noticeService.permanentlyDeleteNotice(parsedId.noticeId)
        : await noticeService.deleteNotice(parsedId.noticeId);

      return sendSuccess(
        res,
        result,
        permanent
          ? "Notice permanently deleted successfully"
          : "Notice deleted successfully"
      );
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete notice");
    }
  }

  async togglePinNotice(req: Request, res: Response) {
    const access = requirePermission(req, ["notices:manage"]);
    if (!access.success) {
      return sendError(res, access.message, access.statusCode);
    }

    const parsedId = parseNoticeId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const updatedNotice = await noticeService.togglePinNotice(parsedId.noticeId);
      return sendSuccess(res, updatedNotice, "Notice pin status toggled successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to toggle pin status");
    }
  }
}

export const noticeController = new NoticeController();
