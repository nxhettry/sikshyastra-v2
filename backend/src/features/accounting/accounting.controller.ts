import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  balanceAdjustmentScopeSchema,
  bulkDirectAdmissionsCommitSchema,
  bulkDirectAdmissionsValidateSchema,
  classProformaQuerySchema,
  createAdmissionSchema,
  createBulkChargeSchema,
  createCollectionSchema,
  feeCollectionSummarySchema,
  feeRuleFiltersSchema,
  feeRuleInputSchema,
  feeRuleUpdateSchema,
  previewBulkChargeSchema,
  proformaInvoiceParamsSchema,
  proformaInvoiceQuerySchema,
  promoteStudentsSchema,
  schoolProfileSchema,
  studentAccountParamsSchema,
  studentAccountQuerySchema,
  studentListFiltersSchema,
  tokenPayloadSchema,
  voidCollectionSchema,
} from "./accounting.dto";
import { accountingBulkAdmissionService } from "./accounting.bulk-admission.service";
import { accountingBalanceAdjustmentService } from "./accounting-balance-adjustment.service";
import {
  ServiceError,
  accountingService,
  createServiceError,
} from "./accounting.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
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
  errors?: unknown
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
    if (!trimmed.startsWith("accessToken=")) {
      continue;
    }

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
    permissions: accountingService.getPermissionsForRole(
      parsed.data.role,
      parsed.data.permissions
    ),
  };
};

const enforcePermissions = (
  req: Request,
  requiredPermissions: string[]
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

  const allowed = accountingService.hasAnyPermission(
    auth.payload.role,
    auth.permissions,
    requiredPermissions
  );

  if (!allowed) {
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
    permissions: auth.permissions,
  };
};

const handleError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;

  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details
    );
  }

  return sendError(res, fallbackMessage, 500, error);
};

class AccountingController {
  async getFeeRules(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:fee_rules:view"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = feeRuleFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      if (parsed.data.resolve) {
        if (!parsed.data.classId) {
          throw createServiceError("classId is required when resolve=true", 400);
        }

        const resolved = await accountingService.resolveFeeRule({
          classId: parsed.data.classId,
          sectionId: parsed.data.sectionId,
          batchId: parsed.data.batchId,
          academicYear: parsed.data.academicYear,
        });

        return sendSuccess(res, resolved, "Fee rule resolved successfully");
      }

      const result = await accountingService.getFeeRules(parsed.data);
      return sendSuccess(res, result, "Fee rules fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch fee rules");
    }
  }

  async createFeeRule(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:fee_rules:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = feeRuleInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.createFeeRule(parsed.data, auth.userId);
      return sendSuccess(res, result, "Fee rule created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create fee rule");
    }
  }

  async updateFeeRule(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:fee_rules:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const ruleId =
      typeof req.params.ruleId === "string"
        ? req.params.ruleId
        : Array.isArray(req.params.ruleId)
        ? req.params.ruleId[0]
        : "";
    if (!ruleId) {
      return sendError(res, "ruleId is required", 400);
    }

    const parsed = feeRuleUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.updateFeeRule(ruleId, parsed.data, auth.userId);
      return sendSuccess(res, result, "Fee rule updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update fee rule");
    }
  }

  async createAdmission(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = createAdmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.createAdmission(parsed.data, auth.userId);
      return sendSuccess(res, result, "Admission created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create admission");
    }
  }

  async validateBulkDirectAdmissions(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create", "users:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = bulkDirectAdmissionsValidateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingBulkAdmissionService.validateBulkDirectAdmissions(
        parsed.data.rows,
      );
      return sendSuccess(res, result, "Bulk direct-admission upload validated");
    } catch (error) {
      return handleError(res, error, "Failed to validate the bulk upload");
    }
  }

  async commitBulkDirectAdmissions(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = bulkDirectAdmissionsCommitSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingBulkAdmissionService.commitBulkDirectAdmissions(
        parsed.data.rows,
        auth.userId,
        { cursor: parsed.data.cursor, pageSize: parsed.data.pageSize },
      );
      return sendSuccess(res, result, "Bulk direct-admission import progressed", 201);
    } catch (error) {
      return handleError(res, error, "Failed to import the students");
    }
  }

  async getBulkAdmissionImportStatus(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const batchId =
      typeof req.params.batchId === "string"
        ? req.params.batchId
        : Array.isArray(req.params.batchId)
          ? req.params.batchId[0]
          : "";
    if (!batchId) {
      return sendError(res, "batchId is required", 400);
    }

    try {
      const result = await accountingBulkAdmissionService.getImportBatchStatus(batchId);
      return sendSuccess(res, result, "Import batch status fetched");
    } catch (error) {
      return handleError(res, error, "Failed to fetch the import batch status");
    }
  }

  async recordCollection(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = createCollectionSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.recordCollection(parsed.data, auth.userId);
      return sendSuccess(res, result, "Collection recorded successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to record collection");
    }
  }

  async voidCollection(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:void"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const receiptId = String(req.params.id || "");
    if (!receiptId) {
      return sendError(res, "Invalid receipt id", 400);
    }

    const parsed = voidCollectionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.voidCollection(
        receiptId,
        auth.userId,
        parsed.data.reason,
      );
      return sendSuccess(res, result, "Receipt voided successfully");
    } catch (error) {
      return handleError(res, error, "Failed to void receipt");
    }
  }

  async previewBulkCharge(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = previewBulkChargeSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.previewBulkCharge(parsed.data);
      return sendSuccess(res, result, "Bulk charge preview generated");
    } catch (error) {
      return handleError(res, error, "Failed to preview bulk charge");
    }
  }

  async createBulkCharge(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = createBulkChargeSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    if (parsed.data.scholarship) {
      const canAward = enforcePermissions(req, ["accounting:scholarships:manage"]);
      if (!canAward.success) {
        return sendError(res, canAward.message, canAward.statusCode);
      }
    }

    try {
      const result = await accountingService.createBulkCharge(parsed.data, auth.userId);
      return sendSuccess(res, result, "Bulk charge posted successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post bulk charge");
    }
  }

  async previewBalanceAdjustmentScope(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = balanceAdjustmentScopeSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingBalanceAdjustmentService.previewBalanceAdjustmentScope(parsed.data);
      return sendSuccess(res, result, "Roster fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch the class roster");
    }
  }

  async listStudents(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = studentListFiltersSchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.listStudents(parsed.data);
      return sendSuccess(res, result, "Students fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch students");
    }
  }

  async getFeeCollectionSummary(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = feeCollectionSummarySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.getFeeCollectionSummary(parsed.data);
      return sendSuccess(res, result, "Fee collection summary fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch fee collection summary");
    }
  }

  async listAdmissionCandidates(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:admissions:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const pendingOnly = req.query.pendingOnly === "true";
    const academicYear =
      typeof req.query.academicYear === "string" ? req.query.academicYear : undefined;

    try {
      const result = await accountingService.listAdmissionCandidates(
        search,
        pendingOnly,
        academicYear,
      );
      return sendSuccess(res, result, "Admission candidates fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch admission candidates");
    }
  }

  async getMyAccount(req: Request, res: Response) {
    const auth = getAuthenticatedUser(req);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const allowedRoles = new Set(["student", "parent"]);
    if (!allowedRoles.has(auth.payload.role)) {
      return sendError(res, "This endpoint is for student/parent roles only", 403);
    }
    const parsedQuery = studentAccountQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }
    try {
      const result = await accountingService.getStudentAccount(
        auth.payload.userId,
        parsedQuery.data.admissionId,
      );
      return sendSuccess(res, result, "Account fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch account");
    }
  }

  async getStudentAccount(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = studentAccountParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.getStudentAccount(parsed.data.studentId);
      return sendSuccess(res, result, "Student account fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch student account");
    }
  }

  async getAnnualStatement(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = studentAccountParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.getAnnualStatement(
        parsed.data.studentId
      );
      return sendSuccess(res, result, "Annual statement generated");
    } catch (error) {
      return handleError(res, error, "Failed to generate annual statement");
    }
  }

  async getStudentProFormaInvoice(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsedParams = proformaInvoiceParamsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    const parsedQuery = proformaInvoiceQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    try {
      const result = await accountingService.getStudentProFormaInvoice(
        parsedParams.data.studentId,
        parsedQuery.data.billingMonth
      );
      return sendSuccess(res, result, "Pro forma invoice generated");
    } catch (error) {
      return handleError(res, error, "Failed to generate pro forma invoice");
    }
  }

  async getClassProFormaInvoices(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:students:view"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = classProformaQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.getClassProFormaInvoices(
        parsed.data.classId,
        parsed.data.sectionId,
        parsed.data.billingMonth
      );
      return sendSuccess(res, result, "Class pro forma invoices generated");
    } catch (error) {
      return handleError(res, error, "Failed to generate class pro forma invoices");
    }
  }

  async getSchoolProfile(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:settings:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    try {
      const result = await accountingService.getSchoolProfile();
      return sendSuccess(res, result, "School profile fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch school profile");
    }
  }

  async updateSchoolProfile(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:settings:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = schoolProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.updateSchoolProfile(parsed.data, auth.userId);
      return sendSuccess(res, result, "School profile updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update school profile");
    }
  }

  async previewPromotions(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["students:promote"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = promoteStudentsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.previewPromoteStudents(parsed.data);
      return sendSuccess(res, result, "Preview generated");
    } catch (error) {
      return handleError(res, error, "Failed to generate preview");
    }
  }

  async promoteStudents(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["students:promote"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = promoteStudentsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const result = await accountingService.promoteStudents(parsed.data, auth.userId);
      return sendSuccess(res, result, "Promotions processed");
    } catch (error) {
      return handleError(res, error, "Failed to process promotions");
    }
  }

  async reversePromotion(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["students:promote:reverse"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const studentId =
      typeof req.params.studentId === "string" ? req.params.studentId : "";
    if (!studentId) {
      return sendError(res, "studentId is required", 400);
    }

    try {
      const result = await accountingService.reversePromotion(studentId, auth.userId);
      return sendSuccess(res, result, "Promotion reversed successfully");
    } catch (error) {
      return handleError(res, error, "Failed to reverse promotion");
    }
  }
}

export const accountingController = new AccountingController();
