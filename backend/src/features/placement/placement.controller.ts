import { Request, Response } from "express";
import {
  batchIdParamSchema,
  placementIdParamSchema,
  placementStatusSchema,
  termIdParamSchema,
} from "./placement.dto";
import { ServiceError, placementService } from "./placement.service";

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

class PlacementController {
  async getTermGrid(req: Request, res: Response) {
    const termId = termIdParamSchema.safeParse(req.params.termId);
    if (!termId.success) {
      return sendError(res, "Invalid term ID", 400);
    }
    try {
      const grid = await placementService.getTermGrid(termId.data);
      return sendSuccess(res, grid, "Term placements fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch term placements");
    }
  }

  async getBatchTimeline(req: Request, res: Response) {
    const batchId = batchIdParamSchema.safeParse(req.params.batchId);
    if (!batchId.success) {
      return sendError(res, "Invalid batch ID", 400);
    }
    try {
      const timeline = await placementService.getBatchTimeline(batchId.data);
      return sendSuccess(res, timeline, "Batch timeline fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch batch timeline");
    }
  }

  async setStatus(req: Request, res: Response) {
    const id = placementIdParamSchema.safeParse(req.params.id);
    if (!id.success) {
      return sendError(res, "Invalid placement ID", 400);
    }
    const validation = placementStatusSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        validation.error.issues.map((err) => ({ field: err.path.join("."), message: err.message })),
      );
    }
    try {
      const placement = await placementService.setStatus(id.data, validation.data.status);
      return sendSuccess(res, placement, "Placement updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update placement");
    }
  }
}

export const placementController = new PlacementController();
