import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { anonymousMessageService } from "./anonymous-messages.service";

const PRINCIPAL_ROLES = new Set(["principal", "admin", "viceprincipal"]);

const submitSchema = z.object({
  content: z.string().min(1, "Message cannot be empty").max(1000, "Message must be 1000 characters or fewer"),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const replySchema = z.object({
  content: z.string().min(1, "Reply cannot be empty").max(1000, "Reply must be 1000 characters or fewer"),
});

const sendSuccess = <T>(res: Response, data: T, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const sendError = (res: Response, message: string, statusCode = 500) =>
  res.status(statusCode).json({ success: false, message, data: null });

const readToken = (req: Request): string | null => {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const cookie of raw.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const val = trimmed.slice("accessToken=".length);
    return val ? decodeURIComponent(val) : null;
  }
  return null;
};

const verifyToken = (req: Request) => {
  const token = readToken(req);
  if (!token) return { success: false as const, statusCode: 401, message: "Authentication required" };
  const secret = process.env.JWT_SECRET;
  if (!secret) return { success: false as const, statusCode: 500, message: "Server misconfiguration" };
  try {
    const payload = jwt.verify(token, secret) as { userId: string; role: string };
    return { success: true as const, payload };
  } catch {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }
};

class AnonymousMessagesController {
  async submit(req: Request, res: Response) {
    const auth = verifyToken(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, parsed.error.issues[0]?.message ?? "Validation failed", 400);
    }

    try {
      const result = await anonymousMessageService.submit(
        parsed.data.content,
        auth.payload.userId,
      );
      return sendSuccess(res, result, "Message sent anonymously", 201);
    } catch (error) {
      console.error("[anonymous-messages] submit failed:", error);
      return sendError(res, "Failed to submit message");
    }
  }

  async list(req: Request, res: Response) {
    const auth = verifyToken(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!PRINCIPAL_ROLES.has(auth.payload.role)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query parameters", 400);

    try {
      const result = await anonymousMessageService.list(parsed.data.page, parsed.data.limit);
      return sendSuccess(res, result);
    } catch {
      return sendError(res, "Failed to fetch messages");
    }
  }

  async listMine(req: Request, res: Response) {
    const auth = verifyToken(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    try {
      const result = await anonymousMessageService.listMine(auth.payload.userId);
      return sendSuccess(res, result);
    } catch (error) {
      console.error("[anonymous-messages] listMine failed:", error);
      return sendError(res, "Failed to fetch your messages");
    }
  }

  async reply(req: Request, res: Response) {
    const auth = verifyToken(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "").trim();
    if (!id) return sendError(res, "Message ID is required", 400);

    const parsed = replySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, parsed.error.issues[0]?.message ?? "Validation failed", 400);
    }

    const fromStaff = PRINCIPAL_ROLES.has(auth.payload.role);

    try {
      const result = await anonymousMessageService.addReply(
        id,
        parsed.data.content,
        auth.payload.userId,
        fromStaff,
      );
      return sendSuccess(res, result, "Reply sent", 201);
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      if (!err.statusCode) console.error("[anonymous-messages] reply failed:", error);
      return sendError(res, err.message || "Failed to send reply", err.statusCode ?? 500);
    }
  }

  async markRead(req: Request, res: Response) {
    const auth = verifyToken(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!PRINCIPAL_ROLES.has(auth.payload.role)) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const id = String(req.params.id || "").trim();
    if (!id) return sendError(res, "Message ID is required", 400);

    try {
      const result = await anonymousMessageService.markRead(id);
      return sendSuccess(res, result, "Message marked as read");
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      return sendError(res, err.message, err.statusCode ?? 500);
    }
  }
}

export const anonymousMessagesController = new AnonymousMessagesController();
