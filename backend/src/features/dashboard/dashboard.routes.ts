import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { dashboardController } from "./dashboard.controller";

const router = Router();
router.use(authenticate);

router.get("/stats", requirePermission("dashboard:view"), (req, res) =>
  dashboardController.getStats(req, res),
);

export default router;
