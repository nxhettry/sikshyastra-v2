import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  bulkTeachersSchema,
  changePasswordSchema,
  createUserSchema,
  forgetPasswordSchema,
  listUsersQuerySchema,
  tokenPayloadSchema,
  updateUserSchema,
} from "./user.dto";
import { ServiceError, userService } from "./user.service";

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
  errors?: unknown,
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

const canManageUsers = (req: Request): boolean => {
  const token = readAccessToken(req);
  if (!token) {
    return false;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return false;
  }

  let verifiedPayload: unknown;
  try {
    verifiedPayload = jwt.verify(token, jwtSecret);
  } catch {
    return false;
  }

  const payload = tokenPayloadSchema.safeParse(verifiedPayload);

  if (!payload.success) {
    return false;
  }

  if (payload.data.role === "principal") {
    return true;
  }

  if (Array.isArray(payload.data.permissions)) {
    return payload.data.permissions.includes("users:manage");
  }

  return payload.data.role === "admin" || payload.data.role === "viceprincipal";
};

const handleServiceError = (
  res: Response,
  error: unknown,
  fallbackMessage: string,
) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details,
    );
  }
  return sendError(res, fallbackMessage, 500, error);
};

class UserController {
  async createUser(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = createUserSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const userResponse = await userService.createUser(validationResult.data);
      return sendSuccess(res, userResponse, "User created successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to create user");
    }
  }

  async getUsers(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listUsersQuerySchema.safeParse(req.query);

    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const result = await userService.getUsers(validationResult.data);

      return sendSuccess(res, result, "Users fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch users");
    }
  }

  async updateUser(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const userIdParam = req.params.userId;
    const userId = Array.isArray(userIdParam) ? userIdParam[0] : userIdParam;
    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const validationResult = updateUserSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const userResponse = await userService.updateUser(
        userId,
        validationResult.data,
      );
      return sendSuccess(res, userResponse, "User updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update user");
    }
  }

  async deleteUser(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const userIdParam = req.params.userId;
    const userId = Array.isArray(userIdParam) ? userIdParam[0] : userIdParam;
    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    try {
      await userService.deleteUser(userId);
      return sendSuccess(res, null, "User deleted successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete user");
    }
  }

  async createCredentials(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const userIdParam = req.params.userId;
    const userId = Array.isArray(userIdParam) ? userIdParam[0] : userIdParam;
    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const override = req.body?.override === true;

    try {
      const credentials = await userService.createCredentials(userId, override);
      return sendSuccess(
        res,
        credentials,
        "Login created — copy the password now, it will not be shown again",
      );
    } catch (error) {
      return handleServiceError(res, error, "Failed to create login");
    }
  }

  async resetPassword(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const userIdParam = req.params.userId;
    const userId = Array.isArray(userIdParam) ? userIdParam[0] : userIdParam;
    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const override = req.body?.override === true;

    try {
      const credentials = await userService.resetPassword(userId, override);
      return sendSuccess(
        res,
        credentials,
        "Password reset — copy it now, it will not be shown again",
      );
    } catch (error) {
      return handleServiceError(res, error, "Failed to reset password");
    }
  }

  async changePassword(req: Request, res: Response) {
    const auth = req.auth;
    if (!auth) {
      return sendError(res, "Authentication required", 401);
    }

    const validationResult = changePasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      await userService.changePassword(
        auth.userId,
        validationResult.data.currentPassword,
        validationResult.data.newPassword,
      );
      return sendSuccess(res, null, "Password changed successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to change password");
    }
  }

  async forgetPassword(req: Request, res: Response) {
    const auth = req.auth;
    if (!auth) {
      return sendError(res, "Authentication required", 401);
    }

    const validationResult = forgetPasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      await userService.forgetPassword(auth.userId, validationResult.data.newPassword);
      return sendSuccess(res, null, "Password reset successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to reset password");
    }
  }

  async validateBulkTeachers(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const parsed = bulkTeachersSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await userService.validateBulkTeachers(parsed.data.rows);
      return sendSuccess(res, result, "Bulk upload validated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to validate the bulk upload");
    }
  }

  async commitBulkTeachers(req: Request, res: Response) {
    if (!canManageUsers(req)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const parsed = bulkTeachersSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    const token = readAccessToken(req);
    let actorId = "system";
    if (token) {
      try {
        const jwtSecret = process.env.JWT_SECRET!;
        const decoded = jwt.verify(token, jwtSecret) as any;
        const payload = tokenPayloadSchema.safeParse(decoded);
        if (payload.success) actorId = payload.data.userId;
      } catch {
        // keep system fallback
      }
    }

    try {
      const result = await userService.commitBulkTeachers(parsed.data.rows, actorId);
      return sendSuccess(res, result, "Teachers imported successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to import the teachers");
    }
  }

  async getCurrentUser(req: Request, res: Response) {
    const accessToken = readAccessToken(req);

    if (!accessToken) {
      return sendError(res, "Authentication required", 401);
    }

    try {
      const result = await userService.getCurrentUser(accessToken);

      // Silent JWT refresh: when permissions or appAccess drift from the JWT claims,
      // the service issues a new token so the next request (including proxy.ts route
      // guards and backend permission checks) sees the live state — no logout required.
      if (result.refreshedToken) {
        res.cookie("accessToken", result.refreshedToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 7 * 1000,
        });
      }

      return sendSuccess(res, result.user, "User retrieved successfully");
    } catch (error) {
      return handleServiceError(
        res,
        error,
        "Failed to retrieve user information",
      );
    }
  }
}

export const userController = new UserController();
