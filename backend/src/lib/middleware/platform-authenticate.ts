import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";

export const platformTokenPayloadSchema = z.object({
  type: z.literal("platform"),
  platformAdminId: z.string().trim().min(1),
  email: z.string().trim().min(1),
  fullname: z.string().trim().min(1),
});

export type PlatformTokenPayload = z.infer<typeof platformTokenPayloadSchema>;

export const PLATFORM_ACCESS_TOKEN_COOKIE = "platformAccessToken";

const readCookie = (req: Request, cookieName: string): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;

  for (const part of rawCookie.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${cookieName}=`)) continue;
    const value = trimmed.slice(cookieName.length + 1);
    return value ? decodeURIComponent(value) : null;
  }

  return null;
};

// Separate from `authenticate` on purpose: platform admins are not tied to
// any School, so this never touches the tenant context (AsyncLocalStorage).
// Platform routes operate on the School table itself via runWithoutTenant().
export const platformAuthenticate = (req: Request, res: Response, next: NextFunction) => {
  const token = readCookie(req, PLATFORM_ACCESS_TOKEN_COOKIE);
  if (!token) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    res.status(500).json({ success: false, message: "JWT_SECRET is not defined" });
    return;
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
    return;
  }

  const parsed = platformTokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
    return;
  }

  req.platformAuth = parsed.data;
  next();
};
