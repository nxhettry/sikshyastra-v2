import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { staffAttendanceController } from "./staff-attendance.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("staff_attendance"));

router.get(
  "/",
  requirePermission("attendance:view_all", "attendance:manage"),
  (req, res) => staffAttendanceController.list(req, res),
);
router.get(
  "/range",
  requirePermission("attendance:view_all", "attendance:manage"),
  (req, res) => staffAttendanceController.listRange(req, res),
);
router.post("/mark", requirePermission("attendance:manage"), (req, res) =>
  staffAttendanceController.mark(req, res),
);
router.post("/bulk-mark", requirePermission("attendance:manage"), (req, res) =>
  staffAttendanceController.bulkMark(req, res),
);
router.post("/:id/resolve", requirePermission("attendance:manage"), (req, res) =>
  staffAttendanceController.resolve(req, res),
);

export default router;
