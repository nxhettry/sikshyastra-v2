import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  generateSymbolNumbersSchema,
  symbolSchemeUpsertSchema,
} from "./exam-symbol.dto";
import { examSymbolService, ServiceError } from "./exam-symbol.service";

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

class ExamSymbolController {
  async getScheme(req: Request, res: Response) {
    try {
      const scheme = await examSymbolService.getScheme(req.params.examType as string);
      return sendSuccess(res, scheme, "Scheme fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch scheme");
    }
  }

  async upsertScheme(req: Request, res: Response) {
    const validation = symbolSchemeUpsertSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const scheme = await examSymbolService.upsertScheme(validation.data);
      return sendSuccess(res, scheme, "Scheme saved successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save scheme");
    }
  }

  async generate(req: Request, res: Response) {
    const validation = generateSymbolNumbersSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await examSymbolService.generate(
        req.params.examId as string,
        validation.data,
        req.auth?.userId
      );
      return sendSuccess(res, result, "Symbol numbers generated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to generate symbol numbers");
    }
  }

  async list(req: Request, res: Response) {
    try {
      const classSectionId = req.query.classSectionId as string | undefined;
      const result = await examSymbolService.listByExam(req.params.examId as string, classSectionId);
      return sendSuccess(res, result, "Symbol numbers fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch symbol numbers");
    }
  }
}

export const examSymbolController = new ExamSymbolController();
