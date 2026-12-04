import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  accountSchema,
  accountUpdateSchema,
  accountLedgerQuerySchema,
  accruePayrollSchema,
  balanceSheetQuerySchema,
  billStudentSchema,
  journalSchema,
  listAccountsQuerySchema,
  listJournalEntriesQuerySchema,
  partyBalancesQuerySchema,
  partyLedgerQuerySchema,
  partyTypeParamSchema,
  payPayrollSchema,
  payVendorSchema,
  profitLossQuerySchema,
  quickCreateExpenseAccountSchema,
  refundReceiptSchema,
  scholarshipSchema,
  sellGoodsToStudentSchema,
  studentReceiptSchema,
  tokenPayloadSchema,
  trialBalanceQuerySchema,
  vendorBillSchema,
  writeOffBadDebtSchema,
} from "./general-ledger.dto";
import {
  ServiceError,
  generalLedgerService,
} from "./general-ledger.service";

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
  error?: unknown,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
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
  if (!rawCookie) return null;

  for (const cookie of rawCookie.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

const VIEW_PERMISSIONS = ["finance:manage", "fees:manage", "ledger:manage"];
const WRITE_PERMISSIONS = ["finance:manage"];

const getAuthenticatedUser = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false as const, statusCode: 401, message: "Authentication required" };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return { success: false as const, statusCode: 500, message: "JWT_SECRET is not defined" };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }

  return { success: true as const, payload: parsed.data };
};

const enforcePermissions = (req: Request, required: string[]) => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) return auth;

  const { role, permissions = [] } = auth.payload;
  if (role === "principal" || role === "admin") {
    return { success: true as const, payload: auth.payload };
  }

  const allowed = required.some((p) => permissions.includes(p));
  if (!allowed) {
    return {
      success: false as const,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }
  return { success: true as const, payload: auth.payload };
};

const handleError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  console.error("[general-ledger]", error);
  return sendError(res, fallbackMessage, 500);
};

class GeneralLedgerController {
  loadDefaultAccounts = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    try {
      const result = await generalLedgerService.loadDefaultAccounts();
      return sendSuccess(res, result.data, result.message, 201);
    } catch (error) {
      return handleError(res, error, "Failed to load default accounts");
    }
  };

  createAccount = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = accountSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const account = await generalLedgerService.createAccount(parsed.data);
      return sendSuccess(res, account, "Account created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create account");
    }
  };

  quickCreateExpenseAccount = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = quickCreateExpenseAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const account = await generalLedgerService.quickCreateExpenseAccount(parsed.data);
      return sendSuccess(res, account, "Expense head created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create expense head");
    }
  };

  listAccounts = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listAccountsQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const accounts = await generalLedgerService.listAccounts(parsed.data);
      return sendSuccess(res, accounts);
    } catch (error) {
      return handleError(res, error, "Failed to list accounts");
    }
  };

  getAccount = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const account = await generalLedgerService.getAccount(id);
      return sendSuccess(res, account);
    } catch (error) {
      return handleError(res, error, "Failed to get account");
    }
  };

  updateAccount = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = accountUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const account = await generalLedgerService.updateAccount(id, parsed.data);
      return sendSuccess(res, account, "Account updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update account");
    }
  };

  deleteAccount = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const result = await generalLedgerService.deleteAccount(id);
      return sendSuccess(res, null, result.message);
    } catch (error) {
      return handleError(res, error, "Failed to delete account");
    }
  };

  createJournalEntry = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = journalSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.createJournalEntry(auth.payload.userId, parsed.data);
      return sendSuccess(res, entry, "Journal entry posted successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post journal entry");
    }
  };

  listJournalEntries = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listJournalEntriesQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const entries = await generalLedgerService.listJournalEntries(parsed.data);
      return sendSuccess(res, entries);
    } catch (error) {
      return handleError(res, error, "Failed to list journal entries");
    }
  };

  getJournalEntry = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const entry = await generalLedgerService.getJournalEntry(id);
      return sendSuccess(res, entry);
    } catch (error) {
      return handleError(res, error, "Failed to get journal entry");
    }
  };

  reverseJournalEntry = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const entry = await generalLedgerService.reverseJournalEntry(auth.payload.userId, id);
      return sendSuccess(res, entry, "Journal entry reversed", 201);
    } catch (error) {
      return handleError(res, error, "Failed to reverse journal entry");
    }
  };

  trialBalance = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = trialBalanceQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const data = await generalLedgerService.trialBalance(parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build trial balance");
    }
  };

  profitLoss = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = profitLossQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const data = await generalLedgerService.profitLoss(parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build profit & loss");
    }
  };

  balanceSheet = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = balanceSheetQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const data = await generalLedgerService.balanceSheet(parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build balance sheet");
    }
  };

  accountLedger = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = accountLedgerQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const data = await generalLedgerService.accountLedger(id, parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build account ledger");
    }
  };

  partyLedger = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const paramParsed = partyTypeParamSchema.safeParse({
      partyType: req.params.partyType,
    });
    if (!paramParsed.success) return sendError(res, "Invalid party type", 400);

    const partyId = String(req.params.partyId || "");
    if (!partyId) return sendError(res, "Invalid party id", 400);

    const parsed = partyLedgerQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);

    try {
      const data = await generalLedgerService.partyLedger(
        paramParsed.data.partyType,
        partyId,
        parsed.data,
      );
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build party ledger");
    }
  };

  partyBalances = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const paramParsed = partyTypeParamSchema.safeParse({
      partyType: req.params.partyType,
    });
    if (!paramParsed.success) return sendError(res, "Invalid party type", 400);

    const parsed = partyBalancesQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);

    try {
      const data = await generalLedgerService.partyBalances(
        paramParsed.data.partyType,
        parsed.data,
      );
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to build party balances");
    }
  };

  // -------------------------------------------------------------------------
  // Posting helpers (school-specific shortcuts).
  // -------------------------------------------------------------------------

  billStudent = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = billStudentSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.billStudent(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Student bill posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to bill student");
    }
  };

  recordStudentReceipt = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = studentReceiptSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.recordStudentReceipt(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Receipt posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to record receipt");
    }
  };

  grantScholarship = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = scholarshipSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.grantScholarship(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Scholarship posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to grant scholarship");
    }
  };

  recordVendorBill = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = vendorBillSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.recordVendorBill(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Vendor bill posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to record vendor bill");
    }
  };

  payVendor = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = payVendorSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.payVendor(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Vendor payment posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to pay vendor");
    }
  };

  accruePayroll = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = accruePayrollSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.accruePayroll(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Payroll accrued", 201);
    } catch (error) {
      return handleError(res, error, "Failed to accrue payroll");
    }
  };

  payPayroll = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = payPayrollSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.payPayroll(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Salary payment posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to pay payroll");
    }
  };

  sellGoodsToStudent = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = sellGoodsToStudentSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entries = await generalLedgerService.sellGoodsToStudent(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entries, "Sale posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post sale");
    }
  };

  refundReceipt = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = refundReceiptSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.refundReceipt(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Refund posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post refund");
    }
  };

  writeOffBadDebt = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = writeOffBadDebtSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await generalLedgerService.writeOffBadDebt(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, entry, "Write-off posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to post write-off");
    }
  };
}

export const generalLedgerController = new GeneralLedgerController();
