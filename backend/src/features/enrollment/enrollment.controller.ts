import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  createEnrollmentSchema,
  transferEnrollmentSchema,
  withdrawEnrollmentSchema,
} from "./enrollment.dto";
import { ServiceError, enrollmentService } from "./enrollment.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) => issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class EnrollmentController {
  async create(req: Request, res: Response) {
    const validation = createEnrollmentSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await enrollmentService.createInitialEnrollment(validation.data, req.auth?.userId || "");
      return sendSuccess(res, result, "Enrollment created", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create enrollment");
    }
  }

  async transfer(req: Request, res: Response) {
    const validation = transferEnrollmentSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await enrollmentService.transferCurrentEnrollment(
        req.params.studentUserId as string,
        validation.data,
        req.auth?.userId || "",
      );
      return sendSuccess(res, result, "Enrollment transferred");
    } catch (error) {
      return handleServiceError(res, error, "Failed to transfer enrollment");
    }
  }

  async withdraw(req: Request, res: Response) {
    const validation = withdrawEnrollmentSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await enrollmentService.withdraw(req.params.studentUserId as string, validation.data);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to withdraw enrollment");
    }
  }

  async getCurrent(req: Request, res: Response) {
    try {
      const result = await enrollmentService.getCurrent(req.params.studentUserId as string);
      return sendSuccess(res, result, "Current enrollment fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch current enrollment");
    }
  }

  async getHistory(req: Request, res: Response) {
    try {
      const result = await enrollmentService.getHistory(req.params.studentUserId as string);
      return sendSuccess(res, result, "Enrollment history fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch enrollment history");
    }
  }

  async getRoster(req: Request, res: Response) {
    try {
      const sectionId = typeof req.query.sectionId === "string" ? req.query.sectionId : undefined;
      const result = await enrollmentService.getRoster(req.params.classId as string, sectionId);
      return sendSuccess(res, result, "Class roster fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch class roster");
    }
  }
}

export const enrollmentController = new EnrollmentController();
