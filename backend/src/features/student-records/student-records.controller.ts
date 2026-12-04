import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  addStudentDocumentSchema,
  addStudentTimelineEntrySchema,
  bulkResetPasswordsSchema,
  bulkStudentsSchema,
  createStudentRecordSchema,
  setOptionalSubjectsSchema,
  studentIdParamSchema,
  studentRecordFiltersSchema,
  tokenPayloadSchema,
  updateStudentRecordSchema,
  updateMyPhotoSchema,
} from "./student-records.dto";
import { ServiceError, studentRecordsService } from "./student-records.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: errors,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
};

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;

  if (!rawCookie) {
    return null;
  }

  const cookies = rawCookie.split(";");
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;

    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

const getAuthenticatedUser = (req: Request) => {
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

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  return {
    success: true as const,
    payload: parsed.data,
  };
};

const hasAnyPermission = (
  req: Request,
  requiredPermissions: string[],
):
  | {
      success: true;
      userId: string;
      role: string;
      permissions: string[];
    }
  | {
      success: false;
      statusCode: number;
      message: string;
    } => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) {
    return auth;
  }

  if (auth.payload.role === "principal") {
    return {
      success: true,
      userId: auth.payload.userId,
      role: auth.payload.role,
      permissions: auth.payload.permissions || [],
    };
  }

  const permissions = auth.payload.permissions || [];
  if (
    !requiredPermissions.some((permission) => permissions.includes(permission))
  ) {
    return {
      success: false,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }

  return {
    success: true,
    userId: auth.payload.userId,
    role: auth.payload.role,
    permissions,
  };
};

const handleError = (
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

class StudentRecordsController {
  async updateMyPhoto(req: Request, res: Response) {
    const auth = req.auth;
    if (!auth) return sendError(res, "Authentication required", 401);
    if (auth.role.toLowerCase() !== "student") {
      return sendError(res, "Only students can update their own photo", 403);
    }
    const parsed = updateMyPhotoSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Choose a valid Cloudinary photo", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await studentRecordsService.updateMyPhoto(auth.userId, parsed.data.photoUrl);
      return sendSuccess(res, result, "Profile photo saved");
    } catch (error) {
      return handleError(res, error, "Failed to save profile photo");
    }
  }

  async listStudentRecords(req: Request, res: Response) {
    const auth = hasAnyPermission(req, [
      "students:view_basic",
      "users:manage",
      "classes:manage",
    ]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = studentRecordFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.listStudentRecords(
        parsed.data,
      );
      return sendSuccess(res, result, "Student records fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch student records");
    }
  }

  async getStudentRecord(req: Request, res: Response) {
    const auth = hasAnyPermission(req, [
      "students:view_basic",
      "users:manage",
      "classes:manage",
    ]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = studentIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.getStudentRecord(
        parsed.data.studentId,
      );
      return sendSuccess(res, result, "Student record fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch student record");
    }
  }

  async createStudentRecord(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = createStudentRecordSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.createStudentRecord(
        parsed.data,
        auth.userId,
      );
      return sendSuccess(
        res,
        result,
        "Student record created successfully",
        201,
      );
    } catch (error) {
      return handleError(
        res,
        error,
        "We couldn't create the student record. Please check the details and try again.",
      );
    }
  }

  async validateBulkStudents(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = bulkStudentsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await studentRecordsService.validateBulkStudents(parsed.data.rows);
      return sendSuccess(res, result, "Bulk upload validated");
    } catch (error) {
      return handleError(res, error, "Failed to validate the bulk upload");
    }
  }

  async commitBulkStudents(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = bulkStudentsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await studentRecordsService.commitBulkStudents(
        parsed.data.rows,
        auth.userId,
      );
      return sendSuccess(res, result, "Students imported successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to import the students");
    }
  }

  async updateStudentRecord(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = studentIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(params.error.issues),
      );
    }

    const parsed = updateStudentRecordSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.updateStudentRecord(
        params.data.studentId,
        parsed.data,
        auth.userId,
      );
      return sendSuccess(res, result, "Student record updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update student record");
    }
  }

  async addStudentDocument(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = studentIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(params.error.issues),
      );
    }

    const parsed = addStudentDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.addStudentDocument(
        params.data.studentId,
        parsed.data,
        auth.userId,
      );
      return sendSuccess(
        res,
        result,
        "Student document uploaded successfully",
        201,
      );
    } catch (error) {
      return handleError(res, error, "Failed to add student document");
    }
  }

  async addTimelineEntry(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = studentIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(params.error.issues),
      );
    }

    const parsed = addStudentTimelineEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }

    try {
      const result = await studentRecordsService.addTimelineEntry(
        params.data.studentId,
        parsed.data,
        auth.userId,
      );
      return sendSuccess(res, result, "Timeline entry added successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to add timeline entry");
    }
  }

  async getOptionalSubjects(req: Request, res: Response) {
    const auth = hasAnyPermission(req, [
      "students:view_basic",
      "users:manage",
      "classes:manage",
    ]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = studentIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(params.error.issues));
    }

    try {
      const result = await studentRecordsService.getOptionalSubjects(params.data.studentId);
      return sendSuccess(res, result, "Optional subjects fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch optional subjects");
    }
  }

  async setOptionalSubjects(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const params = studentIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(params.error.issues));
    }

    const parsed = setOptionalSubjectsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await studentRecordsService.setOptionalSubjects(
        params.data.studentId,
        parsed.data,
        auth.userId,
      );
      return sendSuccess(res, result, "Optional subjects updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update optional subjects");
    }
  }

  async deleteStudentRecord(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = studentIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await studentRecordsService.deleteStudentRecord(parsed.data.studentId);
      return sendSuccess(res, result, "Student record deleted successfully");
    } catch (error) {
      return handleError(res, error, "Failed to delete student record");
    }
  }

  async bulkResetPasswords(req: Request, res: Response) {
    const auth = hasAnyPermission(req, ["users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = bulkResetPasswordsSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await studentRecordsService.bulkResetPasswords(
        parsed.data.studentIds,
        auth.userId,
        parsed.data.override ?? false,
      );
      return sendSuccess(res, result, "Passwords reset successfully");
    } catch (error) {
      return handleError(res, error, "Failed to reset passwords");
    }
  }

  async getMyRecord(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const allowedRoles = new Set(["student", "parent"]);
    if (!allowedRoles.has(auth.payload.role)) {
      return sendError(res, "This endpoint is for student/parent roles only", 403);
    }

    try {
      const record = await studentRecordsService.getStudentRecord(auth.payload.userId);
      return sendSuccess(res, record, "Profile fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch profile");
    }
  }
}

export const studentRecordsController = new StudentRecordsController();
