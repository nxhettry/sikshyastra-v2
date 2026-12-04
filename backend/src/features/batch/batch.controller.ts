import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  batchIdParamSchema,
  createBatchSchema,
  listBatchQuerySchema,
  tokenPayloadSchema,
  updateBatchSchema,
} from "./batch.dto";
import { ServiceError, batchService } from "./batch.service";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["classes:manage", "fee_structure:manage", "dashboard:view"],
  viceprincipal: ["classes:manage", "dashboard:view"],
  coordinator: ["classes:manage", "dashboard:view"],
  teacher: ["dashboard:view"],
  student: ["dashboard:view"],
  parent: ["dashboard:view"],
  accountant: ["fee_structure:manage", "dashboard:view"],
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

class BatchController {
  async getBatches(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "classes:manage",
      "fee_structure:manage",
      "dashboard:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listBatchQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const filters = batchService.normalizeFilters(validationResult.data);
      const result = await batchService.getBatches(filters);
      return sendSuccess(res, result, "Batches fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch batches");
    }
  }

  async createBatch(req: Request, res: Response) {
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

    const validationResult = createBatchSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const batch = await batchService.createBatch(validationResult.data, auth.payload.userId);
      return sendSuccess(res, batch, "Batch created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create batch");
    }
  }

  async updateBatch(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, ["classes:manage"]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);

    const id = Array.isArray(req.params.batchId) ? req.params.batchId[0] : req.params.batchId;
    if (!id) return sendError(res, "batchId is required", 400);

    const parsed = updateBatchSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));

    try {
      const result = await batchService.updateBatch(id, parsed.data, auth.payload.userId);
      return sendSuccess(res, result, "Batch updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update batch");
    }
  }

  async deleteBatch(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, ["classes:manage"]);
    if (!allowed) return sendError(res, "You do not have permission for this action", 403);

    const id = Array.isArray(req.params.batchId) ? req.params.batchId[0] : req.params.batchId;
    if (!id) return sendError(res, "batchId is required", 400);

    try {
      const result = await batchService.deleteBatch(id);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete batch");
    }
  }
}

export const batchController = new BatchController();
