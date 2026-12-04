import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { subscribeSchema, unsubscribeSchema } from "./push.dto";
import { pushService } from "./push.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) =>
  res.status(statusCode).json({ success: false, message, error: errors, data: null });

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

class PushController {
  getPublicKey(_req: Request, res: Response) {
    const publicKey = pushService.getPublicKey();
    if (!publicKey) return sendError(res, "Push notifications are not configured", 503);
    return sendSuccess(res, { publicKey });
  }

  async subscribe(req: Request, res: Response) {
    const parsed = subscribeSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      await pushService.subscribe(req.auth!.userId, parsed.data, req.get("user-agent"));
      return sendSuccess(res, null, "Subscribed to notifications", 201);
    } catch (error) {
      console.error("[push] subscribe failed", error);
      return sendError(res, "Failed to save notification subscription");
    }
  }

  async unsubscribe(req: Request, res: Response) {
    const parsed = unsubscribeSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      await pushService.unsubscribe(req.auth!.userId, parsed.data.endpoint);
      return sendSuccess(res, null, "Unsubscribed from notifications");
    } catch (error) {
      console.error("[push] unsubscribe failed", error);
      return sendError(res, "Failed to remove notification subscription");
    }
  }
}

export const pushController = new PushController();
