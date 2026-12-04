import { NextFunction, Request, Response, Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { payrollController } from "./payroll.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("staff_payroll"));

const VIEW = requirePermission("payroll:view", "payroll:manage");
const MANAGE = requirePermission("payroll:manage");

const SELF = (req: Request, res: Response, next: NextFunction) => {
  const role = req.auth?.role?.toLowerCase();
  if (!role || role === "student" || role === "parent") {
    res.status(403).json({ success: false, message: "Salary details are available to staff only", data: null });
    return;
  }
  next();
};

// Self-service routes must precede the /:userId param routes.
router.get("/me", SELF, (req, res) => payrollController.getMyPayroll(req, res));
router.get("/me/ledger", SELF, (req, res) => payrollController.getMyLedger(req, res));

router.get("/", VIEW, (req, res) => payrollController.listStaffPayroll(req, res));
router.get("/accrual/board", VIEW, (req, res) => payrollController.getAccrualBoard(req, res));
router.post("/accrual", MANAGE, (req, res) => payrollController.runAccrual(req, res));
router.post("/accrual/bulk", MANAGE, (req, res) => payrollController.bulkAccrual(req, res));
router.post("/periods/:periodId/reverse", MANAGE, (req, res) =>
  payrollController.reverseAccrual(req, res),
);
router.post("/pay", MANAGE, (req, res) => payrollController.paySalary(req, res));
router.post("/pay/bulk", MANAGE, (req, res) => payrollController.bulkPay(req, res));
router.post("/bonus", MANAGE, (req, res) => payrollController.recordBonus(req, res));
router.post("/advance", MANAGE, (req, res) => payrollController.giveAdvance(req, res));
router.post("/advance/recover", MANAGE, (req, res) => payrollController.recoverAdvance(req, res));
router.post("/loan", MANAGE, (req, res) => payrollController.giveLoan(req, res));
router.post("/loan/repay", MANAGE, (req, res) => payrollController.repayLoan(req, res));

router.get("/:userId", VIEW, (req, res) => payrollController.getStaffPayrollDetail(req, res));
router.get("/:userId/profile", VIEW, (req, res) => payrollController.getSalaryProfile(req, res));
router.put("/:userId/profile", MANAGE, (req, res) => payrollController.upsertSalaryProfile(req, res));
router.get("/:userId/periods", VIEW, (req, res) => payrollController.listPayrollPeriods(req, res));
router.get("/:userId/ledger", VIEW, (req, res) => payrollController.getStaffLedger(req, res));

export default router;
