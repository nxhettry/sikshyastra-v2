import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createScheduleSchema,
  listScheduleQuerySchema,
  tokenPayloadSchema,
  updateScheduleSchema,
} from "./schedule.dto";
import { scheduleService, ServiceError } from "./schedule.service";
import { resolveViewerClassScope, scopeAllowsClass } from "../../lib/viewer-class-scope";

const STUDENT_VIEWER_ROLES = new Set(["student", "parent"]);
const CLASS_ROUTINE_VIEW_ALL = ["schedule:view", "schedule:manage", "schedule:view_classes"];

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: ["schedule:manage", "schedule:view"],
  viceprincipal: ["schedule:manage", "schedule:view"],
  coordinator: ["schedule:manage", "schedule:view"],
  teacher: ["schedule:view"],
  student: [],
  parent: [],
  accountant: [],
  librarian: [],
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

const canViewAllTeachersSchedules = (role: string) => {
  return ["principal", "admin", "viceprincipal", "coordinator"].includes(role);
};

const handleServiceError = (
  res: Response,
  error: unknown,
  fallbackMessage: string
) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details
    );
  }

  return sendError(res, fallbackMessage, 500, error);
};

class ScheduleController {
  async createSchedule(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = createScheduleSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues)
      );
    }

    try {
      const result = await scheduleService.createSchedule(
        validationResult.data,
        auth.payload.userId
      );

      return sendSuccess(res, result, "Schedule created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Unable to create the schedule. Please check your data and try again");
    }
  }

  async getSchedules(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
      "schedule:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listScheduleQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues)
      );
    }

    try {
      const filters = scheduleService.normalizeFilters(validationResult.data);

      if (!canViewAllTeachersSchedules(auth.payload.role)) {
        filters.teacherId = auth.payload.userId;
      }

      const result = await scheduleService.getSchedules(filters);
      return sendSuccess(res, result, "Schedules fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to fetch schedules. Please try again");
    }
  }

  async getMySchedules(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
      "schedule:view",
      "schedule:view_own",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = listScheduleQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues)
      );
    }

    try {
      const filters = scheduleService.normalizeFilters(validationResult.data);
      filters.teacherId = auth.payload.userId;
      const result = await scheduleService.getSchedules(filters);

      return sendSuccess(res, result, "Schedules fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to fetch schedules. Please try again");
    }
  }

  async getScheduleById(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
      "schedule:view",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    try {
      const scheduleIdParam = req.params.scheduleId;
      const scheduleId = Array.isArray(scheduleIdParam)
        ? scheduleIdParam[0]
        : scheduleIdParam;

      if (!scheduleId) {
        return sendError(res, "Schedule ID is required", 400);
      }

      const result = await scheduleService.getScheduleById(scheduleId);
      return sendSuccess(res, result, "Schedule fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to fetch the schedule. Please try again");
    }
  }

  async updateSchedule(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    const validationResult = updateScheduleSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues)
      );
    }

    try {
      const scheduleIdParam = req.params.scheduleId;
      const scheduleId = Array.isArray(scheduleIdParam)
        ? scheduleIdParam[0]
        : scheduleIdParam;

      if (!scheduleId) {
        return sendError(res, "Schedule ID is required", 400);
      }

      const result = await scheduleService.updateSchedule(
        scheduleId,
        validationResult.data
      );

      return sendSuccess(res, result, "Schedule updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to update the schedule. Please try again");
    }
  }

  async getLatestScheduleForTeacher(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    try {
      const teacherIdParam = req.params.teacherId;
      const teacherId = Array.isArray(teacherIdParam) ? teacherIdParam[0] : teacherIdParam;

      if (!teacherId) {
        return sendError(res, "Teacher ID is required", 400);
      }

      const result = await scheduleService.getLatestScheduleForTeacher(teacherId);
      return sendSuccess(res, result, "Latest schedule fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to fetch the teacher's latest schedule");
    }
  }

  async getClassTimetable(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const classId = req.params.classId as string;
    const sectionId = req.query.sectionId as string | undefined;

    if (!classId || classId.trim() === "") {
      return sendError(res, "classId is required", 400);
    }

    try {
      const scope = await resolveViewerClassScope(auth.payload, CLASS_ROUTINE_VIEW_ALL);
      if (!scopeAllowsClass(scope, sectionId ?? classId)) {
        return sendError(res, "You can only view your own class routine", 403);
      }

      const result = await scheduleService.getClassTimetable(classId, sectionId);
      return sendSuccess(res, result, "Class timetable fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Unable to fetch class timetable");
    }
  }

  async deleteSchedule(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowed = hasAnyPermission(auth.payload.role, auth.payload.permissions, [
      "schedule:manage",
    ]);

    if (!allowed) {
      return sendError(res, "You do not have permission for this action", 403);
    }

    try {
      const scheduleIdParam = req.params.scheduleId;
      const scheduleId = Array.isArray(scheduleIdParam)
        ? scheduleIdParam[0]
        : scheduleIdParam;

      if (!scheduleId) {
        return sendError(res, "Schedule ID is required", 400);
      }

      const permanent = String(req.query.permanent || "false") === "true";

      const result = permanent
        ? await scheduleService.permanentlyDeleteSchedule(scheduleId)
        : await scheduleService.deleteSchedule(scheduleId);

      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Unable to delete the schedule. Please try again");
    }
  }
}

export const scheduleController = new ScheduleController();
