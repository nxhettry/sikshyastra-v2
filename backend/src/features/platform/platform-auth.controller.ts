import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { platformLoginSchema } from "./platform.dto";
import { ServiceError, platformAuthService } from "./platform-auth.service";
import { PLATFORM_ACCESS_TOKEN_COOKIE } from "../../lib/middleware/platform-authenticate";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((err) => ({ field: err.path.join("."), message: err.message }));
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class PlatformAuthController {
  async login(req: Request, res: Response) {
    const validation = platformLoginSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const { admin, token } = await platformAuthService.login(validation.data);

      res.cookie(PLATFORM_ACCESS_TOKEN_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7 * 1000,
      });

      return sendSuccess(res, admin, "Login successful");
    } catch (error) {
      return handleServiceError(res, error, "An unexpected error occurred during login");
    }
  }

  async logout(_req: Request, res: Response) {
    res.clearCookie(PLATFORM_ACCESS_TOKEN_COOKIE, {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    return sendSuccess(res, null, "Logged out successfully");
  }
}

export const platformAuthController = new PlatformAuthController();
