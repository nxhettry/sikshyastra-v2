import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { printDocKindParamSchema, upsertPrintPreferenceSchema } from "./print-preference.dto";
import { printPreferenceService, ServiceError } from "./print-preference.service";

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

class PrintPreferenceController {
  async list(_req: Request, res: Response) {
    try {
      const preferences = await printPreferenceService.listAll();
      return sendSuccess(res, preferences, "Print preferences fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch print preferences");
    }
  }

  async getByDocKind(req: Request, res: Response) {
    const validation = printDocKindParamSchema.safeParse(req.params);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const preference = await printPreferenceService.getByDocKind(validation.data.docKind);
      return sendSuccess(res, preference, "Print preference fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch print preference");
    }
  }

  async setByDocKind(req: Request, res: Response) {
    const paramValidation = printDocKindParamSchema.safeParse(req.params);
    if (!paramValidation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(paramValidation.error.issues));
    }

    const bodyValidation = upsertPrintPreferenceSchema.safeParse(req.body);
    if (!bodyValidation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(bodyValidation.error.issues));
    }

    try {
      const preference = await printPreferenceService.setByDocKind(
        paramValidation.data.docKind,
        bodyValidation.data
      );
      return sendSuccess(res, preference, "Print preference saved successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save print preference");
    }
  }
}

export const printPreferenceController = new PrintPreferenceController();
