import { sendMaintenance } from "../../lib/school-maintenance";
/**
 * HTTP surface for the monthly billing cron.
 *
 * Two endpoints, both gated by `accounting:collections:create`:
 *   POST /api/accounting/monthly-billing/run    — trigger a run (optional
 *                                                 { billingMonth: "YYYY-MM" }
 *                                                 to backfill / replay).
 *   GET  /api/accounting/monthly-billing/runs   — list MonthlyBillingRun rows
 *                                                 (optionally filtered by
 *                                                 ?month=YYYY-MM) for the
 *                                                 ops dashboard.
 *
 * Auth/permission helpers are intentionally re-imported from accounting.dto
 * via accounting.service rather than duplicated — same JWT/cookie story as
 * the rest of the accounting feature.
 */

import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { tokenPayloadSchema } from "./accounting.dto";
import { accountingService } from "./accounting.service";
import { monthlyBillingService } from "./monthly-billing.service";
import { reconcileBilling } from "./reconcile";

const BILLING_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const runMonthlyBillingSchema = z.object({
  billingMonth: z
    .string()
    .regex(BILLING_MONTH_REGEX, "billingMonth must be in YYYY-MM format")
    .optional(),
});

const listRunsQuerySchema = z.object({
  month: z
    .string()
    .regex(BILLING_MONTH_REGEX, "month must be in YYYY-MM format")
    .optional(),
});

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

const enforcePermissions = (
  req: Request,
  requiredPermissions: string[]
):
  | { success: true; userId: string }
  | { success: false; statusCode: number; message: string } => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false, statusCode: 401, message: "Authentication required" };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return { success: false, statusCode: 500, message: "JWT_SECRET is not defined" };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return { success: false, statusCode: 401, message: "Invalid or expired token" };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return { success: false, statusCode: 401, message: "Invalid or expired token" };
  }

  const permissions = accountingService.getPermissionsForRole(
    parsed.data.role,
    parsed.data.permissions
  );
  const allowed = accountingService.hasAnyPermission(
    parsed.data.role,
    permissions,
    requiredPermissions
  );
  if (!allowed) {
    return {
      success: false,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }

  return { success: true, userId: parsed.data.userId };
};

class MonthlyBillingController {
  async run(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = runMonthlyBillingSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    try {
      // Scoped to the caller's own school only — runMonthlyBilling() (plural,
      // used by the cron job) loops over every school in the deployment,
      // which an accountant triggering a manual run must never do.
      const result = await monthlyBillingService.runMonthlyBillingForSchool({
        billingMonth: parsed.data.billingMonth,
        actorId: auth.userId,
      });
      return sendSuccess(res, result, "Monthly billing run complete");
    } catch (error) {
      if ((error as { details?: { code?: string } }).details?.code === "SCHOOL_MAINTENANCE") return sendMaintenance(res);
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode && statusCode < 500) return sendError(res, (error as Error).message, statusCode);
      console.error("[monthly-billing] manual run failed:", error);
      return sendError(res, "Failed to run monthly billing", 500, error);
    }
  }

  async listRuns(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:collections:create"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsed = listRunsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    try {
      const rows = await monthlyBillingService.listRuns(parsed.data.month);
      return sendSuccess(res, { runs: rows, total: rows.length });
    } catch (error) {
      console.error("[monthly-billing] list runs failed:", error);
      return sendError(res, "Failed to list monthly billing runs", 500, error);
    }
  }

  /**
   * Backfills period buckets + payment allocations and recomputes admission
   * balances from the ledger. Defaults to a dry-run (no writes); pass
   * { apply: true } to persist. Returns a reconciliation summary.
   */
  async reconcile(req: Request, res: Response) {
    const auth = enforcePermissions(req, ["accounting:settings:manage"]);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const apply = req.body?.apply === true;

    try {
      const report = await reconcileBilling({ dryRun: !apply });
      return sendSuccess(
        res,
        report,
        apply ? "Reconciliation applied" : "Reconciliation dry-run complete",
      );
    } catch (error) {
      console.error("[accounting] reconcile failed:", error);
      return sendError(res, "Failed to reconcile billing", 500, error);
    }
  }
}

export const monthlyBillingController = new MonthlyBillingController();
