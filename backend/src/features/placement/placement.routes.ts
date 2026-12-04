import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { placementController } from "./placement.controller";

// Placement cells are created by admission and rollover, never by hand —
// there is no create/delete here on purpose. Reads back the grid those
// flows produce; the only write is closing a cell out.
const router = Router();
router.use(authenticate);

router.get("/term/:termId", (req, res) => placementController.getTermGrid(req, res));
router.get("/batch/:batchId/timeline", (req, res) => placementController.getBatchTimeline(req, res));
router.patch("/:id/status", requirePermission("classes:manage"), (req, res) =>
  placementController.setStatus(req, res),
);

export default router;
