import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { courseCreationSchema, courseUpdateSchema, renameLevelSchema } from "../course/course.dto";
import { ServiceError, platformCourseService } from "./platform-course.service";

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

class PlatformCourseController {
  async list(req: Request, res: Response) {
    try {
      const result = await platformCourseService.list(req.params.id as string);
      return sendSuccess(res, result, "Courses fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch courses");
    }
  }

  async create(req: Request, res: Response) {
    const validation = courseCreationSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformCourseService.create(
        req.params.id as string,
        validation.data,
        req.platformAuth?.platformAdminId,
      );
      return sendSuccess(res, result, "Course created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create course");
    }
  }

  async update(req: Request, res: Response) {
    const validation = courseUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformCourseService.update(
        req.params.id as string,
        req.params.courseId as string,
        validation.data,
        req.platformAuth?.platformAdminId,
      );
      return sendSuccess(res, result, "Course updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update course");
    }
  }

  async renameLevel(req: Request, res: Response) {
    const validation = renameLevelSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformCourseService.renameLevel(
        req.params.id as string,
        req.params.courseId as string,
        req.params.classId as string,
        validation.data,
      );
      return sendSuccess(res, result, "Level renamed successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to rename level");
    }
  }

  async remove(req: Request, res: Response) {
    try {
      const result = await platformCourseService.remove(req.params.id as string, req.params.courseId as string);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete course");
    }
  }
}

export const platformCourseController = new PlatformCourseController();
