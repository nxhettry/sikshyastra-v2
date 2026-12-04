import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createHomeworkSchema,
  homeworkIdSchema,
  listHomeworkQuerySchema,
  tokenPayloadSchema,
  updateHomeworkSchema,
} from "./homework.dto";
import { ServiceError, homeworkService } from "./homework.service";
import { homeworkRepository } from "./homework.repo";

// Roles that are allowed to view/manage homework across all teachers. Everyone
// else is scoped to their own records (teachers can only see what they assigned).
const PRIVILEGED_ROLES = new Set([
  "principal",
  "admin",
  "viceprincipal",
  "coordinator",
]);

// Students and parents browse homework by class — they must not have teacherId forced.
const STUDENT_ROLES = new Set(["student", "parent"]);

const isPrivileged = (role: string) => PRIVILEGED_ROLES.has(role);

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200,
) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown,
) => {
  return res
    .status(statusCode)
    .json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) {
    return null;
  }

  for (const cookie of rawCookie.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) {
      continue;
    }
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

const getAuthenticatedPayload = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Authentication required",
    };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return {
      success: false as const,
      statusCode: 500,
      message: "JWT_SECRET is not defined",
    };
  }

  let verifiedPayload: unknown;
  try {
    verifiedPayload = jwt.verify(token, jwtSecret);
  } catch {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  const payload = tokenPayloadSchema.safeParse(verifiedPayload);
  if (!payload.success) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  return { success: true as const, payload: payload.data };
};

const parseHomeworkId = (req: Request) => {
  const idParam = req.params.id;
  const id = Array.isArray(idParam) ? idParam[0] : idParam;

  if (!id) {
    return {
      success: false as const,
      statusCode: 400,
      message: "Homework ID is required",
    };
  }

  const parsed = homeworkIdSchema.safeParse(id);
  if (!parsed.success) {
    return {
      success: false as const,
      statusCode: 400,
      message: "Invalid homework ID format",
    };
  }

  return { success: true as const, id };
};

const handleServiceError = (
  res: Response,
  error: unknown,
  fallbackMessage: string,
) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details,
    );
  }
  return sendError(res, fallbackMessage, 500, error);
};

class HomeworkController {
  async createHomework(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = createHomeworkSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const homework = await homeworkService.createHomework({
        ...validationResult.data,
        teacherId: auth.payload.userId,
      });
      return sendSuccess(res, homework, "Homework assigned successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to assign homework");
    }
  }

  async getHomeworks(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = listHomeworkQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const filters = homeworkService.normalizeFilters(validationResult.data);
      if (isPrivileged(auth.payload.role)) {
        // Privileged roles see all homework across teachers.
      } else if (STUDENT_ROLES.has(auth.payload.role)) {
        // Students/parents browse by class — strip any teacherId they may pass.
        delete filters.teacherId;
      } else {
        // Teachers see only homework they assigned.
        filters.teacherId = auth.payload.userId;
      }

      const result = await homeworkService.getHomeworks(filters);
      return sendSuccess(res, result, "Homeworks fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch homeworks");
    }
  }

  async getMyHomeworks(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validationResult = listHomeworkQuerySchema.safeParse(req.query);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const filters = homeworkService.normalizeFilters(validationResult.data);
      const { role, userId, classId, sectionId } = auth.payload;

      if (isPrivileged(role)) {
        // no additional scope — sees all
      } else if (role === "student") {
        if (!classId) {
          return sendSuccess(res, { homeworks: [], total: 0 }, "Your homeworks fetched successfully");
        }
        filters.classId = classId;
        if (sectionId) filters.sectionId = sectionId;
      } else if (role === "parent") {
        const childrenClasses = await homeworkRepository.findParentChildrenClassInfo(userId);
        const validClasses = childrenClasses.filter((c): c is { classId: string; sectionId: string | null } => c.classId !== null);
        if (validClasses.length === 0) {
          return sendSuccess(res, { homeworks: [], total: 0 }, "Your homeworks fetched successfully");
        }
        filters.classFilters = validClasses.map((c) => ({ classId: c.classId, sectionId: c.sectionId }));
      } else {
        filters.teacherId = userId;
      }

      const result = await homeworkService.getHomeworks(filters);
      return sendSuccess(res, result, "Your homeworks fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch your homeworks");
    }
  }

  async getHomeworkById(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseHomeworkId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const homework = await homeworkService.getHomeworkById(parsedId.id);
      if (!homework) {
        return sendError(res, "Homework not found", 404);
      }

      const canView = await this.canView(auth.payload, homework);
      if (!canView) {
        return sendError(res, "You do not have access to this homework", 403);
      }

      return sendSuccess(res, homework, "Homework fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch homework");
    }
  }

  async updateHomework(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseHomeworkId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    const validationResult = updateHomeworkSchema.safeParse(req.body);
    if (!validationResult.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(validationResult.error.issues),
      );
    }

    try {
      const guard = await this.assertCanMutate(auth.payload, parsedId.id);
      if (!guard.success) {
        return sendError(res, guard.message, guard.statusCode);
      }

      const updated = await homeworkService.updateHomework(
        parsedId.id,
        validationResult.data,
      );
      return sendSuccess(res, updated, "Homework updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update homework");
    }
  }

  async deleteHomework(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedId = parseHomeworkId(req);
    if (!parsedId.success) {
      return sendError(res, parsedId.message, parsedId.statusCode);
    }

    try {
      const guard = await this.assertCanMutate(auth.payload, parsedId.id);
      if (!guard.success) {
        return sendError(res, guard.message, guard.statusCode);
      }

      await homeworkService.deleteHomework(parsedId.id);
      return sendSuccess(res, null, "Homework deleted successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete homework");
    }
  }

  private classScope(homework: {
    classId: unknown;
    sectionId: unknown;
  }): { classId?: string; sectionId?: string | null } {
    const classId =
      homework.classId && typeof homework.classId === "object"
        ? (homework.classId as { _id?: string })._id
        : (homework.classId as string | undefined);
    const sectionId =
      homework.sectionId && typeof homework.sectionId === "object"
        ? (homework.sectionId as { _id?: string })._id
        : (homework.sectionId as string | null | undefined);
    return { classId, sectionId: sectionId ?? null };
  }

  // Mirrors the list scoping in getMyHomeworks: a class member sees homework for
  // their class, and the section is only narrowed when the viewer is tied to a
  // specific section (a sectionless viewer sees all sections of their class).
  private matchesClass(
    scope: { classId?: string; sectionId?: string | null },
    classId?: string | null,
    sectionId?: string | null,
  ): boolean {
    if (!classId || scope.classId !== classId) return false;
    if (sectionId && scope.sectionId !== sectionId) return false;
    return true;
  }

  private async canView(
    payload: { userId: string; role: string; classId?: string; sectionId?: string },
    homework: { teacherId: unknown; classId: unknown; sectionId: unknown },
  ): Promise<boolean> {
    if (isPrivileged(payload.role)) return true;

    if (payload.role === "student") {
      const scope = this.classScope(homework);
      return this.matchesClass(scope, payload.classId, payload.sectionId ?? null);
    }

    if (payload.role === "parent") {
      const scope = this.classScope(homework);
      const childrenClasses = await homeworkRepository.findParentChildrenClassInfo(
        payload.userId,
      );
      return childrenClasses.some((child) =>
        this.matchesClass(scope, child.classId, child.sectionId),
      );
    }

    // Teachers (and any other role) may only view homework they assigned.
    return this.ownerId(homework) === payload.userId;
  }

  private ownerId(homework: { teacherId: unknown }): string | undefined {
    const teacher = homework.teacherId;
    if (teacher && typeof teacher === "object") {
      return (teacher as { _id?: string })._id;
    }
    return typeof teacher === "string" ? teacher : undefined;
  }

  private async assertCanMutate(
    payload: { userId: string; role: string },
    id: string,
  ) {
    if (isPrivileged(payload.role)) {
      return { success: true as const };
    }

    const homework = await homeworkService.getHomeworkById(id);
    if (!homework) {
      return {
        success: false as const,
        statusCode: 404,
        message: "Homework not found",
      };
    }

    if (this.ownerId(homework) !== payload.userId) {
      return {
        success: false as const,
        statusCode: 403,
        message: "You can only modify your own homework",
      };
    }

    return { success: true as const };
  }
}

export const homeworkController = new HomeworkController();
