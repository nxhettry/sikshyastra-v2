import { Request, Response } from "express";
import {
  academicTermIdParamSchema,
  academicTermStatusSchema,
  academicYearIdParamSchema,
} from "./academic-term.dto";
import { ServiceError, academicTermService } from "./academic-term.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class AcademicTermController {
  async listByYear(req: Request, res: Response) {
    const academicYearId = academicYearIdParamSchema.safeParse(req.params.academicYearId);
    if (!academicYearId.success) {
      return sendError(res, "Invalid academic year ID", 400);
    }
    try {
      const terms = await academicTermService.listByYear(academicYearId.data);
      return sendSuccess(res, terms, "Academic terms fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch academic terms");
    }
  }

  async getById(req: Request, res: Response) {
    const id = academicTermIdParamSchema.safeParse(req.params.id);
    if (!id.success) {
      return sendError(res, "Invalid term ID", 400);
    }
    try {
      const term = await academicTermService.getById(id.data);
      return sendSuccess(res, term, "Academic term fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch academic term");
    }
  }

  async setStatus(req: Request, res: Response) {
    const id = academicTermIdParamSchema.safeParse(req.params.id);
    if (!id.success) {
      return sendError(res, "Invalid term ID", 400);
    }
    const validation = academicTermStatusSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        validation.error.issues.map((err) => ({ field: err.path.join("."), message: err.message })),
      );
    }
    try {
      const term = await academicTermService.setStatus(
        id.data,
        validation.data.status,
        req.auth?.userId || "",
      );
      return sendSuccess(res, term, "Academic term updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update academic term");
    }
  }
}

export const academicTermController = new AcademicTermController();
