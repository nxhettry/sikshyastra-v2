import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { runWithSchool } from "../tenant-context";
import { isSchoolInMaintenance, sendMaintenance } from "../school-maintenance";

export const schoolTokenPayloadSchema = z.object({
  type: z.literal("school"),
  userId: z.string().trim().min(1),
  schoolId: z.string().trim().min(1),
  schoolSlug: z.string().trim().min(1),
  schoolName: z.string().trim().min(1),
  username: z.string().trim().min(1),
  fullname: z.string().trim().min(1),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  appAccess: z.array(z.string()).optional(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
});

export type SchoolTokenPayload = z.infer<typeof schoolTokenPayloadSchema>;

const ACCESS_TOKEN_COOKIE = "accessToken";

export const readCookie = (req: Request, cookieName: string): string | null => {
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

// Mounted per-router in app.ts ahead of every tenant-scoped feature route.
// Verifies the school-session JWT once, exposes it as req.auth, and — this is
// the important part — activates the AsyncLocalStorage tenant context for the
// rest of the request, which is what lets the Prisma extension in prisma.ts
// automatically scope every query by schoolId.
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const token = readCookie(req, ACCESS_TOKEN_COOKIE);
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

  const parsed = schoolTokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
    return;
  }

  req.auth = parsed.data;
  try {
    if (await isSchoolInMaintenance(parsed.data.schoolId)) {
      sendMaintenance(res);
      return;
    }
    await runWithSchool(parsed.data.schoolId, next);
  } catch (error) {
    next(error);
  }
};

export const requirePermission = (...requiredPermissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const granted = new Set(auth.permissions ?? []);
    const allowed = requiredPermissions.some((permission) => granted.has(permission));
    if (!allowed) {
      res.status(403).json({ success: false, message: "You do not have permission to do this." });
      return;
    }

    next();
  };
};

// Server-side twin of the sidebar's feature-flag filter — a school with a
// module toggled off gets a 403 here even if a client bypasses the UI.
export const requireFeature = (...requiredFeatures: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const enabled = new Set(auth.features ?? []);
    const allowed = requiredFeatures.some((feature) => enabled.has(feature));
    if (!allowed) {
      res.status(403).json({ success: false, message: "This feature is not enabled for your school." });
      return;
    }

    next();
  };
};
