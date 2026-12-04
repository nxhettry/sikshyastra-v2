import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { fiscalYearCreationSchema, fiscalYearUpdateSchema } from "../fiscal-year/fiscal-year.dto";
import { ServiceError, platformFiscalYearService } from "./platform-fiscal-year.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((err) => ({ field: err.path.join("."), message: err.message }));
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class PlatformFiscalYearController {
  async list(req: Request, res: Response) {
    try {
      const result = await platformFiscalYearService.list(req.params.id as string);
      return sendSuccess(res, result, "Fiscal years fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch fiscal years");
    }
  }

  async create(req: Request, res: Response) {
    const validation = fiscalYearCreationSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformFiscalYearService.create(
        req.params.id as string,
        validation.data,
        req.platformAuth?.platformAdminId ?? "platform",
      );
      return sendSuccess(res, result, "Fiscal year created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create fiscal year");
    }
  }

  async update(req: Request, res: Response) {
    const validation = fiscalYearUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformFiscalYearService.update(
        req.params.id as string,
        req.params.fiscalYearId as string,
        validation.data,
        req.platformAuth?.platformAdminId ?? "platform",
      );
      return sendSuccess(res, result, "Fiscal year updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update fiscal year");
    }
  }

  async setCurrent(req: Request, res: Response) {
    try {
      const result = await platformFiscalYearService.setCurrent(
        req.params.id as string,
        req.params.fiscalYearId as string,
      );
      return sendSuccess(res, result, "Fiscal year set as current");
    } catch (error) {
      return handleServiceError(res, error, "Failed to set current fiscal year");
    }
  }

  async close(req: Request, res: Response) {
    try {
      const result = await platformFiscalYearService.close(
        req.params.id as string,
        req.params.fiscalYearId as string,
      );
      return sendSuccess(res, result, "Fiscal year closed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to close fiscal year");
    }
  }

  async previewCarryForward(req: Request, res: Response) {
    try {
      const result = await platformFiscalYearService.previewCarryForward(
        req.params.id as string,
        req.params.fiscalYearId as string,
      );
      return sendSuccess(res, result, "Carry-forward preview generated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to preview balance carry-forward");
    }
  }

  async applyCarryForward(req: Request, res: Response) {
    try {
      const result = await platformFiscalYearService.applyCarryForward(
        req.params.id as string,
        req.params.fiscalYearId as string,
        req.platformAuth?.platformAdminId ?? "platform",
      );
      return sendSuccess(res, result, "Balances carried forward");
    } catch (error) {
      return handleServiceError(res, error, "Failed to carry forward balances");
    }
  }
}

export const platformFiscalYearController = new PlatformFiscalYearController();
