import { sendMaintenance } from "../../lib/school-maintenance";
import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema } from "./auth.dto";
import { ServiceError, authService } from "./auth.service";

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

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if ((serviceError.details as { code?: string })?.code === "SCHOOL_MAINTENANCE") return sendMaintenance(res);
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

class AuthController {
  async login(req: Request, res: Response) {
    const validationResult = loginSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      const { userResponse, token } = await authService.login(validationResult.data, {
        userAgent: req.get("user-agent"),
      });

      res.cookie("accessToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7 * 1000,
      });

      return sendSuccess(res, userResponse, "Login successful");
    } catch (error) {
      return handleServiceError(res, error, "An unexpected error occurred during login");
    }
  }

  async logout(_req: Request, res: Response) {
    res.clearCookie("accessToken", {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });

    return sendSuccess(res, null, "Logged out successfully");
  }

  async forgotPassword(req: Request, res: Response) {
    const validationResult = forgotPasswordSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    const genericMessage = "If that account exists, we've sent a password reset email.";

    try {
      await authService.requestPasswordReset(validationResult.data);
      return sendSuccess(res, null, genericMessage);
    } catch (error) {
      // Still don't leak anything specific on failure — log server-side via
      // handleServiceError's fallback path, but keep the response generic.
      return handleServiceError(res, error, genericMessage);
    }
  }

  async resetPassword(req: Request, res: Response) {
    const validationResult = resetPasswordSchema.safeParse(req.body);

    if (!validationResult.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validationResult.error.issues));
    }

    try {
      await authService.resetPasswordWithToken(validationResult.data);
      return sendSuccess(res, null, "Password reset successfully — you can now log in");
    } catch (error) {
      return handleServiceError(res, error, "Failed to reset password");
    }
  }
}

export const authController = new AuthController();
