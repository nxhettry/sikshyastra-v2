import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  classNoteIdSchema,
  createClassNoteSchema,
  listClassNotesQuerySchema,
  updateClassNoteSchema,
} from "./class-note.dto";
import { classNoteService, ServiceError, Viewer } from "./class-note.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) =>
  res.status(statusCode).json({ success: false, message, error: errors, data: null });

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

const viewerOf = (req: Request): Viewer => ({
  userId: req.auth!.userId,
  role: req.auth!.role,
  permissions: req.auth!.permissions,
});

const parseNoteId = (req: Request) => classNoteIdSchema.safeParse(req.params.id);

class ClassNoteController {
  async list(req: Request, res: Response) {
    const validation = listClassNotesQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await classNoteService.list(viewerOf(req), validation.data);
      return sendSuccess(res, result, "Notes fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch notes");
    }
  }

  async getById(req: Request, res: Response) {
    const id = parseNoteId(req);
    if (!id.success) return sendError(res, "Invalid note ID format", 400);
    try {
      const note = await classNoteService.getById(viewerOf(req), id.data);
      return sendSuccess(res, note, "Note fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch note");
    }
  }

  async create(req: Request, res: Response) {
    const validation = createClassNoteSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const note = await classNoteService.create(viewerOf(req), validation.data);
      return sendSuccess(res, note, "Note shared successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to share note");
    }
  }

  async update(req: Request, res: Response) {
    const id = parseNoteId(req);
    if (!id.success) return sendError(res, "Invalid note ID format", 400);
    const validation = updateClassNoteSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const note = await classNoteService.update(viewerOf(req), id.data, validation.data);
      return sendSuccess(res, note, "Note updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update note");
    }
  }

  async delete(req: Request, res: Response) {
    const id = parseNoteId(req);
    if (!id.success) return sendError(res, "Invalid note ID format", 400);
    try {
      const result = await classNoteService.delete(viewerOf(req), id.data);
      return sendSuccess(res, result, "Note deleted successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete note");
    }
  }
}

export const classNoteController = new ClassNoteController();
