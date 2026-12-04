import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { reportsController } from "./reports.controller";

// Mirrors the admin Reports section gate (src/lib/rbac/navAccess.ts).
const REPORT_PERMISSIONS = ["finance:manage", "results:manage", "attendance:view_all"];

const router = Router();
router.use(authenticate, requireFeature("reports"), requirePermission(...REPORT_PERMISSIONS));

router.get("/attendance", reportsController.attendance);
router.get("/performance/exams", reportsController.performanceExams);
router.get("/performance", reportsController.performance);
router.get("/schedule", reportsController.schedule);
router.get("/activity", reportsController.activity);

export default router;
