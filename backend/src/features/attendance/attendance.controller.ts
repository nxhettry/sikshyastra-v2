import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  AttendanceLogsQueryDto,
  attendanceLogsQuerySchema,
  syncAttendanceSchema,
  syncDeviceUsersSchema,
} from "./attendance.dto";
import type { LogTimestampFilter } from "./attendance.repo";
import { attendanceService } from "./attendance.service";
import { findSchoolBySlug } from "../../lib/school-lookup";
import { sendMaintenance } from "../../lib/school-maintenance";
import { runWithSchool } from "../../lib/tenant-context";
import { verifyDeviceSecret } from "../../lib/device-secret";
import { nepalDaysWindow } from "../../lib/nepal-time";

const DEVICE_SECRET_HEADER = "x-device-secret";

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["attendance:view_all", "attendance:manage", "attendance:devices"],
  viceprincipal: ["attendance:view_all", "attendance:manage"],
  coordinator: ["attendance:view_all", "attendance:manage", "attendance:devices"],
  teacher: ["attendance:view_own"],
  student: ["attendance:view_own"],
  parent: ["attendance:view_own"],
  accountant: ["attendance:view_all", "attendance:manage"],
  librarian: ["attendance:view_own"],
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

const parseDate = (value?: string) => {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }

  return parsed;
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

const sendInvalidDeviceRequest = (res: Response, issues: ZodIssue[]) =>
  res.status(400).json({
    success: false,
    error: "Invalid request data",
    details: issues,
  });

// Device endpoints are unauthenticated by session: they resolve the tenant
// from schoolSlug and authenticate with the x-device-secret header, since the
// slug itself is public.
const runDeviceSync = async <T>(
  req: Request,
  res: Response,
  schoolSlug: string,
  failureMessage: string,
  work: () => Promise<T>
) => {
  try {
    const school = await findSchoolBySlug(schoolSlug);
    if (!school || !school.isActive) {
      return res.status(401).json({ success: false, error: "Invalid school code" });
    }

    const deviceSecret = req.headers[DEVICE_SECRET_HEADER];
    if (!school.attendanceDeviceSecretHash || typeof deviceSecret !== "string") {
      return res.status(401).json({ success: false, error: "Invalid or missing device secret" });
    }

    const secretValid = await verifyDeviceSecret(deviceSecret, school.attendanceDeviceSecretHash);
    if (!secretValid) {
      return res.status(401).json({ success: false, error: "Invalid or missing device secret" });
    }

    if (school.isMaintenance) return sendMaintenance(res);
    const result = await runWithSchool(school.id, work);
    return res.status(200).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : failureMessage;
    return res.status(500).json({ success: false, error: message });
  }
};

// `from`/`to` name whole Nepal days; the legacy instant params keep their old inclusive reading.
const resolveLogWindow = (query: AttendanceLogsQueryDto): LogTimestampFilter | undefined | null => {
  if (query.from || query.to) return nepalDaysWindow(query.from, query.to);

  const startDate = parseDate(query.startDate);
  const endDate = parseDate(query.endDate);
  if (!startDate && !endDate) return undefined;
  return { ...(startDate ? { gte: startDate } : {}), ...(endDate ? { lte: endDate } : {}) };
};

class AttendanceController {
  async getAttendanceLogs(req: Request, res: Response) {
    const auth = req.auth;
    if (!auth) {
      return sendError(res, "Authentication required", 401);
    }

    const canViewOwn = hasAnyPermission(auth.role, auth.permissions, ["attendance:view_own"]);
    const canViewAll = hasAnyPermission(auth.role, auth.permissions, ["attendance:view_all"]);

    if (!canViewOwn && !canViewAll) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const parsedQuery = attendanceLogsQuerySchema.safeParse(req.query);

    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    const queryUserId = parsedQuery.data.userId;
    const ownUserId = auth.userId;

    const timestamp = resolveLogWindow(parsedQuery.data);
    if (timestamp === null) {
      return sendError(res, "from/to must be dates in YYYY-MM-DD format, with from on or before to", 400);
    }

    if (canViewAll && !queryUserId) {
      const result = await attendanceService.getAllAttendance(timestamp);
      return sendSuccess(res, result, "Attendance logs fetched successfully");
    }

    const effectiveUserId = queryUserId || ownUserId;

    if (!canViewAll && effectiveUserId !== ownUserId) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const result = await attendanceService.getAttendanceByUser(effectiveUserId, timestamp);

    return sendSuccess(res, result, "Attendance logs fetched successfully");
  }

  async syncAttendance(req: Request, res: Response) {
    const parsedBody = syncAttendanceSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendInvalidDeviceRequest(res, parsedBody.error.issues);
    }

    return runDeviceSync(req, res, parsedBody.data.schoolSlug, "Failed to sync attendance logs", () =>
      attendanceService.syncAttendanceLogs(parsedBody.data.logs)
    );
  }

  async syncDeviceUsers(req: Request, res: Response) {
    const parsedBody = syncDeviceUsersSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendInvalidDeviceRequest(res, parsedBody.error.issues);
    }

    return runDeviceSync(req, res, parsedBody.data.schoolSlug, "Failed to sync device users", () =>
      attendanceService.syncDeviceUsers(parsedBody.data)
    );
  }
}

export const attendanceController = new AttendanceController();
