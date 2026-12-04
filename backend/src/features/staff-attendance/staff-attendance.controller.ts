import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  bulkMarkStaffAttendanceSchema,
  listStaffAttendanceQuerySchema,
  listStaffAttendanceRangeQuerySchema,
  markStaffAttendanceSchema,
  resolveStaffAttendanceSchema,
  staffAttendanceIdParamSchema,
} from "./staff-attendance.dto";
import { ServiceError, staffAttendanceService } from "./staff-attendance.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class StaffAttendanceController {
  async list(req: Request, res: Response) {
    const validation = listStaffAttendanceQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const rows = await staffAttendanceService.listForDate(
        validation.data.date,
        validation.data.departmentId,
      );
      return sendSuccess(res, rows, "Staff attendance fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch staff attendance");
    }
  }

  async listRange(req: Request, res: Response) {
    const validation = listStaffAttendanceRangeQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const rows = await staffAttendanceService.listForRange(
        validation.data.startDate,
        validation.data.endDate,
        validation.data.departmentId,
        validation.data.userId,
      );
      return sendSuccess(res, rows, "Staff attendance fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch staff attendance");
    }
  }

  async mark(req: Request, res: Response) {
    const validation = markStaffAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const row = await staffAttendanceService.mark(validation.data, req.auth!.userId);
      return sendSuccess(res, row, "Attendance marked successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to mark attendance");
    }
  }

  async bulkMark(req: Request, res: Response) {
    const validation = bulkMarkStaffAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await staffAttendanceService.bulkMark(validation.data, req.auth!.userId);
      return sendSuccess(res, result, "Attendance marked successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to bulk-mark attendance");
    }
  }

  async resolve(req: Request, res: Response) {
    const idValidation = staffAttendanceIdParamSchema.safeParse(req.params.id);
    if (!idValidation.success) {
      return sendError(res, "Invalid attendance record ID", 400);
    }

    const validation = resolveStaffAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const row = await staffAttendanceService.resolve(
        idValidation.data,
        validation.data,
        req.auth!.userId,
      );
      return sendSuccess(res, row, "Attendance conflict resolved successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to resolve attendance conflict");
    }
  }
}

export const staffAttendanceController = new StaffAttendanceController();
