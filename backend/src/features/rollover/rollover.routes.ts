import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { rolloverController } from "./rollover.controller";

const router = Router();
router.use(authenticate);

router.get("/:courseId/preview", requirePermission("students:promote"), (req, res) =>
  rolloverController.preview(req, res),
);
router.post("/:courseId/commit", requirePermission("students:promote"), (req, res) =>
  rolloverController.commit(req, res),
);

export default router;
