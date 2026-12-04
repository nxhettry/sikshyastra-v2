import type { NextFunction, Request, Response } from "express";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { schoolFeatureService } from "../school-feature/school-feature.service";

/**
 * Platform toggle: fee rules, course sessions and the monthly fee run. When a
 * school has it off, fees are posted through Bulk Charges only and
 * scholarships are flat credits for one academic year.
 */
export const AUTO_BILLING_FEATURE = "fee_auto_billing";

export const isAutoBillingEnabled = async (schoolId: string = getCurrentSchoolId()) =>
  (await schoolFeatureService.getEnabledFeatureKeys(schoolId)).includes(AUTO_BILLING_FEATURE);

export const autoBillingDisabledError = () =>
  Object.assign(new Error("Fee setup is turned off for this school; post fees through Bulk Charges."), {
    statusCode: 403,
  });

/** Route guard for fee setup writes; reads the live toggle, not the token's copy. */
export const requireAutoBilling = async (_req: Request, res: Response, next: NextFunction) => {
  if (await isAutoBillingEnabled()) return next();
  res.status(403).json({ success: false, message: autoBillingDisabledError().message });
};
