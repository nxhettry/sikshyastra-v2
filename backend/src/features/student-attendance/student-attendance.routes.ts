import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { studentAttendanceController } from "./student-attendance.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("attendance_management"));

router.get(
  "/",
  requirePermission("attendance:view_all", "attendance:manage"),
  (req, res) => studentAttendanceController.list(req, res),
);
router.get(
  "/range",
  requirePermission("attendance:view_all", "attendance:manage"),
  (req, res) => studentAttendanceController.listRange(req, res),
);
router.post("/mark", requirePermission("attendance:manage"), (req, res) =>
  studentAttendanceController.mark(req, res),
);
router.post("/bulk-mark", requirePermission("attendance:manage"), (req, res) =>
  studentAttendanceController.bulkMark(req, res),
);
router.post("/:id/resolve", requirePermission("attendance:manage"), (req, res) =>
  studentAttendanceController.resolve(req, res),
);

export default router;
