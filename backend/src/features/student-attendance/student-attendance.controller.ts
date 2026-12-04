import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  bulkMarkStudentAttendanceSchema,
  listStudentAttendanceQuerySchema,
  listStudentAttendanceRangeQuerySchema,
  markStudentAttendanceSchema,
  resolveStudentAttendanceSchema,
  studentAttendanceIdParamSchema,
} from "./student-attendance.dto";
import { ServiceError, studentAttendanceService } from "./student-attendance.service";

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

class StudentAttendanceController {
  async list(req: Request, res: Response) {
    const validation = listStudentAttendanceQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const rows = await studentAttendanceService.listForDate(
        validation.data.date,
        validation.data.classId,
      );
      return sendSuccess(res, rows, "Student attendance fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch student attendance");
    }
  }

  async listRange(req: Request, res: Response) {
    const validation = listStudentAttendanceRangeQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const rows = await studentAttendanceService.listForRange(
        validation.data.startDate,
        validation.data.endDate,
        validation.data.classId,
        validation.data.studentId,
      );
      return sendSuccess(res, rows, "Student attendance fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch student attendance");
    }
  }

  async mark(req: Request, res: Response) {
    const validation = markStudentAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const row = await studentAttendanceService.mark(validation.data, req.auth!.userId);
      return sendSuccess(res, row, "Attendance marked successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to mark attendance");
    }
  }

  async bulkMark(req: Request, res: Response) {
    const validation = bulkMarkStudentAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await studentAttendanceService.bulkMark(validation.data, req.auth!.userId);
      return sendSuccess(res, result, "Attendance marked successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to bulk-mark attendance");
    }
  }

  async resolve(req: Request, res: Response) {
    const idValidation = studentAttendanceIdParamSchema.safeParse(req.params.id);
    if (!idValidation.success) {
      return sendError(res, "Invalid attendance record ID", 400);
    }

    const validation = resolveStudentAttendanceSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const row = await studentAttendanceService.resolve(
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

export const studentAttendanceController = new StudentAttendanceController();
