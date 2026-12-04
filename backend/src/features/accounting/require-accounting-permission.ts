import { NextFunction, Request, Response } from "express";
import { accountingService } from "./accounting.service";

/**
 * Route guard with the same rule as the accounting controllers' checks:
 * principal and "*" always pass, otherwise any one of `required` grants access.
 */
export const requireAccountingPermission =
  (...required: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const permissions = accountingService.getPermissionsForRole(auth.role, auth.permissions);
    if (!accountingService.hasAnyPermission(auth.role, permissions, required)) {
      res.status(403).json({ success: false, message: "You do not have permission for this action" });
      return;
    }
    next();
  };
