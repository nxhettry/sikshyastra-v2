import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  accrualBoardQuerySchema,
  bonusSchema,
  bulkAccrualSchema,
  bulkPaySchema,
  cashMoveSchema,
  paySalarySchema,
  recoverAdvanceSchema,
  runAccrualSchema,
  salaryProfileSchema,
  staffLedgerQuerySchema,
} from "./payroll.dto";
import { ServiceError, payrollService } from "./payroll.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  console.error("[payroll]", error);
  return sendError(res, fallbackMessage, 500);
};

class PayrollController {
  async listStaffPayroll(req: Request, res: Response) {
    try {
      const rows = await payrollService.listStaffPayroll();
      return sendSuccess(res, rows);
    } catch (error) {
      return handleServiceError(res, error, "Failed to list staff payroll");
    }
  }

  async getStaffPayrollDetail(req: Request, res: Response) {
    try {
      const data = await payrollService.getStaffPayrollDetail(req.params.userId as string);
      return sendSuccess(res, data);
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch staff payroll detail");
    }
  }

  async getSalaryProfile(req: Request, res: Response) {
    try {
      const profile = await payrollService.getSalaryProfile(req.params.userId as string);
      return sendSuccess(res, profile);
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch salary profile");
    }
  }

  async upsertSalaryProfile(req: Request, res: Response) {
    const parsed = salaryProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const profile = await payrollService.upsertSalaryProfile(req.params.userId as string, parsed.data);
      return sendSuccess(res, profile, "Salary profile saved");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save salary profile");
    }
  }

  async getAccrualBoard(req: Request, res: Response) {
    const parsed = accrualBoardQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const rows = await payrollService.getAccrualBoard(parsed.data.bsYear, parsed.data.bsMonth);
      return sendSuccess(res, rows);
    } catch (error) {
      return handleServiceError(res, error, "Failed to build accrual board");
    }
  }

  async listPayrollPeriods(req: Request, res: Response) {
    try {
      const rows = await payrollService.listPayrollPeriods(req.params.userId as string);
      return sendSuccess(res, rows);
    } catch (error) {
      return handleServiceError(res, error, "Failed to list payroll periods");
    }
  }

  async runAccrual(req: Request, res: Response) {
    const parsed = runAccrualSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await payrollService.runAccrual(req.auth!.userId, parsed.data);
      return sendSuccess(res, result, "Salary accrued", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to accrue salary");
    }
  }

  async bulkAccrual(req: Request, res: Response) {
    const parsed = bulkAccrualSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await payrollService.bulkAccrual(req.auth!.userId, parsed.data);
      return sendSuccess(res, result, "Bulk accrual complete", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to run bulk accrual");
    }
  }

  async reverseAccrual(req: Request, res: Response) {
    try {
      const entry = await payrollService.reverseAccrual(req.auth!.userId, req.params.periodId as string);
      return sendSuccess(res, entry, "Accrual reversed");
    } catch (error) {
      return handleServiceError(res, error, "Failed to reverse accrual");
    }
  }

  async paySalary(req: Request, res: Response) {
    const parsed = paySalarySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.paySalary(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Salary paid", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to pay salary");
    }
  }

  async bulkPay(req: Request, res: Response) {
    const parsed = bulkPaySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await payrollService.bulkPay(req.auth!.userId, parsed.data);
      return sendSuccess(res, result, "Bulk payment complete", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to run bulk payment");
    }
  }

  async recordBonus(req: Request, res: Response) {
    const parsed = bonusSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.recordBonus(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Bonus recorded", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to record bonus");
    }
  }

  async giveAdvance(req: Request, res: Response) {
    const parsed = cashMoveSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.giveAdvance(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Advance recorded", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to record advance");
    }
  }

  async recoverAdvance(req: Request, res: Response) {
    const parsed = recoverAdvanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.recoverAdvance(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Advance recovered", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to recover advance");
    }
  }

  async giveLoan(req: Request, res: Response) {
    const parsed = cashMoveSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.giveLoan(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Loan recorded", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to record loan");
    }
  }

  async repayLoan(req: Request, res: Response) {
    const parsed = cashMoveSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const entry = await payrollService.repayLoan(req.auth!.userId, parsed.data);
      return sendSuccess(res, entry, "Loan repayment recorded", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to record loan repayment");
    }
  }

  async getMyPayroll(req: Request, res: Response) {
    try {
      const data = await payrollService.getMyPayroll(req.auth!.userId);
      return sendSuccess(res, data);
    } catch (error) {
      return handleServiceError(res, error, "Failed to load your salary details");
    }
  }

  async getMyLedger(req: Request, res: Response) {
    const parsed = staffLedgerQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const data = await payrollService.getStaffLedger(req.auth!.userId, parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleServiceError(res, error, "Failed to build your salary ledger");
    }
  }

  async getStaffLedger(req: Request, res: Response) {
    const parsed = staffLedgerQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const data = await payrollService.getStaffLedger(req.params.userId as string, parsed.data);
      return sendSuccess(res, data);
    } catch (error) {
      return handleServiceError(res, error, "Failed to build staff ledger");
    }
  }
}

export const payrollController = new PayrollController();
