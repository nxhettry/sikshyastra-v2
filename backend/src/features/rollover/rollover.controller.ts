import { Request, Response } from "express";
import { commitRolloverSchema, courseIdParamSchema } from "./rollover.dto";
import { ServiceError, rolloverService } from "./rollover.service";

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

class RolloverController {
  async preview(req: Request, res: Response) {
    const courseId = courseIdParamSchema.safeParse(req.params.courseId);
    if (!courseId.success) {
      return sendError(res, "Invalid course ID", 400);
    }
    try {
      const result = await rolloverService.previewRollover(courseId.data);
      return sendSuccess(res, result, "Rollover preview generated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to generate rollover preview");
    }
  }

  async commit(req: Request, res: Response) {
    const courseId = courseIdParamSchema.safeParse(req.params.courseId);
    if (!courseId.success) {
      return sendError(res, "Invalid course ID", 400);
    }
    const validation = commitRolloverSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        validation.error.issues.map((err) => ({ field: err.path.join("."), message: err.message })),
      );
    }
    try {
      const result = await rolloverService.commitRollover(courseId.data, validation.data, req.auth?.userId || "");
      return sendSuccess(res, result, "Rollover committed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to commit rollover");
    }
  }
}

export const rolloverController = new RolloverController();
