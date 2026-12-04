import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  createExamSchema,
  examFiltersSchema,
  examIdParamsSchema,
  examRoutinesQuerySchema,
  examResultFiltersSchema,
  finalizeExamSchema,
  assignmentIdParamsSchema,
  assignmentStatusSchema,
  resultEntryToggleSchema,
  upsertExamAssignmentsSchema,
  updateExamAssignmentSchema,
  saveDraftSchema,
  tokenPayloadSchema,
  unlockResultsSchema,
  updateExamSchema,
  upsertExamResultsSchema,
  createRetakeSchema,
} from "./exam.dto";
import { ServiceError, examService } from "./exam.service";
import { examRoutineService } from "./exam-routine.service";
import { resolveViewerClassScope } from "../../lib/viewer-class-scope";

const EXAM_ROUTINE_VIEW_ALL = ["exams:view", "exams:manage", "results:manage", "schedule:view_classes"];

const defaultRolePermissions: Record<string, string[]> = {
  principal: ["*"],
  admin: [
    "exams:manage",
    "exams:view",
    "results:manage",
    "results:review",
    "results:publish",
  ],
  viceprincipal: [
    "exams:manage",
    "exams:view",
    "results:manage",
    "results:review",
    "results:publish",
  ],
  coordinator: [
    "exams:manage",
    "exams:view",
    "results:manage",
    "results:review",
    "results:publish",
  ],
  teacher: ["exams:view", "results:enter"],
  student: ["exams:view"],
  parent: ["exams:view"],
  accountant: [],
  librarian: [],
};

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
) =>
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown
) =>
  res.status(statusCode).json({
    success: false,
    message,
    error: errors,
    data: null,
  });

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }));

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;
  const cookies = rawCookie.split(";");
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }
  return null;
};

const getAuthenticatedPayload = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false as const, statusCode: 401, message: "Authentication required" };
  }
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return { success: false as const, statusCode: 500, message: "JWT_SECRET is not defined" };
  }
  let verifiedPayload: unknown;
  try {
    verifiedPayload = jwt.verify(token, jwtSecret);
  } catch {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }
  const payload = tokenPayloadSchema.safeParse(verifiedPayload);
  if (!payload.success) {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }
  return { success: true as const, payload: payload.data };
};

const hasAnyPermission = (
  role: string,
  permissionsFromToken: string[] | undefined,
  requiredPermissions: string[]
) => {
  if (role === "principal") return true;
  const effective =
    permissionsFromToken && permissionsFromToken.length > 0
      ? permissionsFromToken
      : defaultRolePermissions[role] || [];
  if (effective.includes("*")) return true;
  return requiredPermissions.some((perm) => effective.includes(perm));
};

const handleServiceError = (
  res: Response,
  error: unknown,
  fallback: string
) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallback, 500, error);
};

const requireExamId = (req: Request, res: Response): string | null => {
  const parsed = examIdParamsSchema.safeParse(req.params);
  if (!parsed.success) {
    sendError(res, "examId is required", 400, mapZodErrors(parsed.error.issues));
    return null;
  }
  return parsed.data.examId;
};

class ExamController {
  async getRetakeCandidates(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["exams:manage", "results:manage"])) return sendError(res, "You do not have permission for this action", 403);
    const examId = requireExamId(req, res); if (!examId) return;
    try { return sendSuccess(res, await examService.getRetakeCandidates(examId), "Retake candidates fetched"); }
    catch (error) { return handleServiceError(res, error, "Failed to fetch retake candidates"); }
  }

  async createRetake(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["exams:manage", "results:manage"])) return sendError(res, "You do not have permission for this action", 403);
    const examId = requireExamId(req, res); if (!examId) return;
    const parsed = createRetakeSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try { return sendSuccess(res, await examService.createRetake(examId, parsed.data, auth.payload.userId), "Retake exam created", 201); }
    catch (error) { return handleServiceError(res, error, "Failed to create retake"); }
  }

  async getBestResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["exams:view", "results:manage", "results:publish"])) return sendError(res, "You do not have permission for this action", 403);
    const examId = requireExamId(req, res); if (!examId) return;
    try { return sendSuccess(res, await examService.getBestResults(examId), "Best results fetched"); }
    catch (error) { return handleServiceError(res, error, "Failed to fetch best results"); }
  }

  async listExams(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "exams:manage",
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const parsed = examFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.listExams(parsed.data);
      return sendSuccess(res, result, "Exams fetched");
    } catch (error) {
      console.error("[ExamController] listExams error:", error);
      return handleServiceError(res, error, "Failed to fetch exams");
    }
  }

  async getExam(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "exams:manage",
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const exam = await examService.getExamById(examId);
      return sendSuccess(res, exam, "Exam fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch exam");
    }
  }

  async createExam(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:manage",
        "results:manage",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const parsed = createExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const exam = await examService.createExam(parsed.data, auth.payload.userId);
      return sendSuccess(res, exam, "Exam created", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create exam");
    }
  }

  async updateExam(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:manage",
        "results:manage",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = updateExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const exam = await examService.updateExam(examId, parsed.data, auth.payload.userId);
      return sendSuccess(res, exam, "Exam updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update exam");
    }
  }

  async deleteExam(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:manage",
        "results:manage",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const result = await examService.deleteExam(examId, auth.payload.userId);
      return sendSuccess(res, result, "Exam deleted");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete exam");
    }
  }

  async saveDraft(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:manage",
        "results:manage",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = saveDraftSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const version = await examService.saveDraft(examId, parsed.data, auth.payload.userId);
      return sendSuccess(res, version, "Draft saved", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to save draft");
    }
  }

  async finalize(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:manage",
        "results:manage",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = finalizeExamSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const exam = await examService.finalizeExam(examId, parsed.data, auth.payload.userId);
      return sendSuccess(res, exam, "Exam finalized");
    } catch (error) {
      return handleServiceError(res, error, "Failed to finalize exam");
    }
  }

  async markCompleted(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const exam = await examService.markExamCompleted(examId, auth.payload.userId);
      return sendSuccess(res, exam, "Exam marked completed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to mark exam completed");
    }
  }

  async publishResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "results:manage",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const result = await examService.publishExamResults(
        examId,
        auth.payload.userId
      );
      return sendSuccess(res, result, "Results published");
    } catch (error) {
      return handleServiceError(res, error, "Failed to publish results");
    }
  }

  async toggleResultEntry(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = resultEntryToggleSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const exam = await examService.setResultEntryEnabled(
        examId,
        parsed.data,
        auth.payload.userId
      );
      return sendSuccess(res, exam, "Result entry updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update result entry");
    }
  }

  async listMyAssignments(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    try {
      const result = await examService.listMyAssignments(auth.payload);
      return sendSuccess(res, result, "Assignments fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch assignments");
    }
  }

  async listExamRoutines(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = examRoutinesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const scope = await resolveViewerClassScope(auth.payload, EXAM_ROUTINE_VIEW_ALL);
      const result = await examRoutineService.listExamRoutines(scope, parsed.data.classSectionId);
      return sendSuccess(res, result, "Exam routines fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch exam routines");
    }
  }

  async listAssignmentSuggestions(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const result = await examRoutineService.listAssignmentSuggestions(examId);
      return sendSuccess(res, result, "Assignment suggestions fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch assignment suggestions");
    }
  }

  async listAssignments(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const result = await examService.listAssignments(examId, auth.payload);
      return sendSuccess(res, result, "Assignments fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch assignments");
    }
  }

  async upsertAssignments(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = upsertExamAssignmentsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.upsertAssignments(
        examId,
        parsed.data,
        auth.payload.userId
      );
      return sendSuccess(res, result, "Assignments saved");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save assignments");
    }
  }

  async updateAssignment(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const assignmentParams = assignmentIdParamsSchema.safeParse(req.params);
    if (!assignmentParams.success) {
      return sendError(res, "assignmentId is required", 400, mapZodErrors(assignmentParams.error.issues));
    }
    const parsed = updateExamAssignmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.updateAssignment(
        examId,
        assignmentParams.data.assignmentId,
        parsed.data,
        auth.payload.userId
      );
      return sendSuccess(res, result, "Assignment updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update assignment");
    }
  }

  async updateAssignmentStatus(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const assignmentParams = assignmentIdParamsSchema.safeParse(req.params);
    if (!assignmentParams.success) {
      return sendError(res, "assignmentId is required", 400, mapZodErrors(assignmentParams.error.issues));
    }
    const parsed = assignmentStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.updateAssignmentStatus(
        examId,
        assignmentParams.data.assignmentId,
        parsed.data,
        auth.payload
      );
      return sendSuccess(res, result, "Assignment status updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update assignment status");
    }
  }

  async listVersions(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "exams:manage",
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const versions = await examService.listVersions(examId);
      return sendSuccess(res, versions, "Versions fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch versions");
    }
  }

  async listAuditLogs(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "exams:manage",
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    try {
      const logs = await examService.listAuditLogs(examId);
      return sendSuccess(res, logs, "Audit logs fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch audit logs");
    }
  }

  async upsertResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (!hasAnyPermission(auth.payload.role, auth.payload.permissions, ["results:manage", "results:enter"])) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = upsertExamResultsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.upsertResults(examId, parsed.data, auth.payload);
      return sendSuccess(res, result, "Results saved");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save results");
    }
  }

  async unlockResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    // Only managers can unlock — once unlocked, the audit log records who did it.
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "results:manage",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = unlockResultsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.unlockResults(examId, parsed.data, auth.payload);
      return sendSuccess(res, result, "Results unlocked");
    } catch (error) {
      return handleServiceError(res, error, "Failed to unlock results");
    }
  }

  async listResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "results:manage",
        "results:enter",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const examId = requireExamId(req, res);
    if (!examId) return;
    const parsed = examResultFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await examService.listResultsForActor(examId, parsed.data, auth.payload);
      return sendSuccess(res, result, "Results fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch results");
    }
  }

  async getStudentExams(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    if (
      !hasAnyPermission(auth.payload.role, auth.payload.permissions, [
        "exams:view",
        "results:manage",
        "results:review",
        "results:publish",
      ])
    ) {
      return sendError(res, "You do not have permission for this action", 403);
    }
    const studentId = String(req.params.studentId || "").trim();
    if (!studentId) return sendError(res, "studentId is required", 400);
    try {
      const result = await examService.getStudentExams(studentId);
      return sendSuccess(res, result, "Student exams fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch student exams");
    }
  }

  async getMyResults(req: Request, res: Response) {
    const auth = getAuthenticatedPayload(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const allowedRoles = new Set(["student", "parent"]);
    if (!allowedRoles.has(auth.payload.role)) {
      return sendError(res, "This endpoint is for student/parent roles only", 403);
    }
    try {
      const result = await examService.getStudentExams(auth.payload.userId);
      return sendSuccess(res, result, "Results fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch results");
    }
  }
}

export const examController = new ExamController();
