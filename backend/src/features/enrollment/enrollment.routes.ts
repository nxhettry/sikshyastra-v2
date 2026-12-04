import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { enrollmentController } from "./enrollment.controller";

const router = Router();
router.use(authenticate);

router.get("/class/:classId/roster", (req, res) => enrollmentController.getRoster(req, res));
router.get("/student/:studentUserId/current", (req, res) => enrollmentController.getCurrent(req, res));
router.get("/student/:studentUserId/history", (req, res) => enrollmentController.getHistory(req, res));

router.post("/", requirePermission("classes:manage"), (req, res) => enrollmentController.create(req, res));
router.post("/student/:studentUserId/transfer", requirePermission("classes:manage"), (req, res) =>
  enrollmentController.transfer(req, res),
);
router.post("/student/:studentUserId/withdraw", requirePermission("classes:manage"), (req, res) =>
  enrollmentController.withdraw(req, res),
);

export default router;
