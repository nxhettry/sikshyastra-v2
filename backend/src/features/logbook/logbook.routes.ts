import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { logbookController } from "./logbook.controller";

// Mirrors the admin Reports section gate (src/lib/rbac/navAccess.ts).
const REPORT_PERMISSIONS = ["finance:manage", "results:manage", "attendance:view_all"];

const router = Router();
router.use(authenticate);

router.post("/", (req, res) => logbookController.createLogbook(req, res));
router.get("/", (req, res) => logbookController.getLogbooks(req, res));
router.get("/my", (req, res) => logbookController.getMyLogbooks(req, res));
router.get(
  "/analytics",
  requireFeature("reports"),
  requirePermission(...REPORT_PERMISSIONS),
  (req, res) => logbookController.getAnalytics(req, res)
);
router.get("/:id", (req, res) => logbookController.getLogbookById(req, res));
router.put("/:id", (req, res) => logbookController.updateLogbook(req, res));
router.delete("/:id", (req, res) => logbookController.deleteLogbook(req, res));

export default router;
