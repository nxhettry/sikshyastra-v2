import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { fiscalYearCreationSchema, fiscalYearUpdateSchema } from "./fiscal-year.dto";
import { ServiceError, fiscalYearService } from "./fiscal-year.service";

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

class FiscalYearController {
  async createFiscalYear(req: Request, res: Response) {
    const validation = fiscalYearCreationSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const createdBy = req.platformAuth?.platformAdminId ?? "platform";
      const result = await fiscalYearService.createFiscalYear(validation.data, createdBy);
      return sendSuccess(res, result, "Fiscal year created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create fiscal year");
    }
  }

  async updateFiscalYear(req: Request, res: Response) {
    const validation = fiscalYearUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const updatedBy = req.platformAuth?.platformAdminId ?? "platform";
      const result = await fiscalYearService.updateFiscalYear(
        req.params.fiscalYearId as string,
        validation.data,
        updatedBy,
      );
      return sendSuccess(res, result, "Fiscal year updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update fiscal year");
    }
  }

  async setCurrent(req: Request, res: Response) {
    try {
      const result = await fiscalYearService.setCurrent(req.params.fiscalYearId as string);
      return sendSuccess(res, result, "Fiscal year set as current");
    } catch (error) {
      return handleServiceError(res, error, "Failed to set current fiscal year");
    }
  }

  async close(req: Request, res: Response) {
    try {
      const result = await fiscalYearService.close(req.params.fiscalYearId as string);
      return sendSuccess(res, result, "Fiscal year closed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to close fiscal year");
    }
  }

  async getFiscalYears(_req: Request, res: Response) {
    try {
      const result = await fiscalYearService.getFiscalYears();
      return sendSuccess(res, result, "Fiscal years fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch fiscal years");
    }
  }

  async getCurrentFiscalYear(_req: Request, res: Response) {
    try {
      const result = await fiscalYearService.getCurrentFiscalYear();
      return sendSuccess(res, result, "Current fiscal year fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch current fiscal year");
    }
  }
}

export const fiscalYearController = new FiscalYearController();
