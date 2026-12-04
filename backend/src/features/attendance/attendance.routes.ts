import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { attendanceController } from "./attendance.controller";

const router = Router();

// Called by the device agent, not a logged-in user — see runDeviceSync in
// attendance.controller.ts for how the school and device are authenticated.
router.post("/sync", (req, res) => attendanceController.syncAttendance(req, res));
router.post("/sync/device-users", (req, res) => attendanceController.syncDeviceUsers(req, res));
router.get("/logs", authenticate, (req, res) => attendanceController.getAttendanceLogs(req, res));

export default router;
