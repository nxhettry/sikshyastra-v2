import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  copyDaySchema,
  createRoutineSchema,
  createSlotSchema,
  routineIdentitySchema,
  updateRoutineSchema,
  updateSlotSchema,
  upsertPeriodsSchema,
} from "./routine.dto";
import { routineService, ServiceError } from "./routine.service";
import { buildTeacherTimetable } from "./teacher-timetable.service";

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

class RoutineController {
  async getRoutine(req: Request, res: Response) {
    const validation = routineIdentitySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const { classId, sectionId, academicYear } = validation.data;
      const routine = await routineService.getOrNull(classId, sectionId, academicYear);
      return sendSuccess(res, routine, "Routine fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch routine");
    }
  }

  async getMyTimetable(req: Request, res: Response) {
    const teacherId = req.auth?.userId;
    if (!teacherId) {
      return sendError(res, "Authentication required", 401);
    }

    try {
      const timetable = await buildTeacherTimetable(teacherId);
      return sendSuccess(res, timetable, "Timetable fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch timetable");
    }
  }

  async getTeacherTimetable(req: Request, res: Response) {
    const teacherIdParam = req.params.teacherId;
    const teacherId = Array.isArray(teacherIdParam) ? teacherIdParam[0] : teacherIdParam;
    if (!teacherId) {
      return sendError(res, "Teacher ID is required", 400);
    }

    try {
      const timetable = await buildTeacherTimetable(teacherId);
      return sendSuccess(res, timetable, "Timetable fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch timetable");
    }
  }

  async ensureRoutine(req: Request, res: Response) {
    const validation = createRoutineSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const routine = await routineService.ensureRoutine(validation.data, req.auth?.userId);
      return sendSuccess(res, routine, "Routine ready", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create routine");
    }
  }

  async getRoutineById(req: Request, res: Response) {
    try {
      const routine = await routineService.getById(req.params.routineId as string);
      return sendSuccess(res, routine, "Routine fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch routine");
    }
  }

  async updateRoutine(req: Request, res: Response) {
    const validation = updateRoutineSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const routine = await routineService.updateRoutine(
        req.params.routineId as string,
        validation.data,
        req.auth?.userId
      );
      return sendSuccess(res, routine, "Routine updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update routine");
    }
  }

  async createSlot(req: Request, res: Response) {
    const validation = createSlotSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const slot = await routineService.createSlot(
        req.params.routineId as string,
        validation.data
      );
      return sendSuccess(res, slot, "Slot created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create slot");
    }
  }

  async updateSlot(req: Request, res: Response) {
    const validation = updateSlotSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const slot = await routineService.updateSlot(
        req.params.routineId as string,
        req.params.slotId as string,
        validation.data
      );
      return sendSuccess(res, slot, "Slot updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update slot");
    }
  }

  async previewSlotDelete(req: Request, res: Response) {
    try {
      const preview = await routineService.previewSlotDelete(
        req.params.routineId as string,
        req.params.slotId as string
      );
      return sendSuccess(res, preview, "Preview ready");
    } catch (error) {
      return handleServiceError(res, error, "Failed to preview slot delete");
    }
  }

  async deleteSlot(req: Request, res: Response) {
    try {
      const result = await routineService.deleteSlot(
        req.params.routineId as string,
        req.params.slotId as string
      );
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete slot");
    }
  }

  async upsertPeriods(req: Request, res: Response) {
    const validation = upsertPeriodsSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await routineService.upsertPeriods(
        req.params.routineId as string,
        validation.data
      );
      return sendSuccess(res, result, "Periods saved successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save periods");
    }
  }

  async copyDay(req: Request, res: Response) {
    const validation = copyDaySchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await routineService.copyDay(
        req.params.routineId as string,
        validation.data
      );
      return sendSuccess(res, result, "Day copied successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to copy day");
    }
  }
}

export const routineController = new RoutineController();
