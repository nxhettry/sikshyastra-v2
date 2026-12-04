import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { attendanceDeviceController as controller } from "./attendance-device.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("staff_attendance", "attendance_management"));

const canView = requirePermission("attendance:view_all", "attendance:devices");
const canManage = requirePermission("attendance:devices");

router.get("/summary", canView, (req, res) => controller.summary(req, res));
router.get("/punches", canView, (req, res) => controller.listPunches(req, res));
router.get("/punches/export", canView, (req, res) => controller.exportPunches(req, res));
router.get("/ids", canView, (req, res) => controller.listDeviceIds(req, res));
router.get("/auto-match", canView, (req, res) => controller.autoMatch(req, res));
router.get("/unlinked-users", canView, (req, res) => controller.listUnlinkedUsers(req, res));
router.get("/unlinked-users/export", canView, (req, res) => controller.exportUnlinkedUsers(req, res));
router.get("/people", canView, (req, res) => controller.searchPeople(req, res));
router.get("/grid", canView, (req, res) => controller.getGrid(req, res));

router.post("/grid", canManage, (req, res) => controller.saveGrid(req, res));
router.post("/links", canManage, (req, res) => controller.createLink(req, res));
router.post("/links/bulk", canManage, (req, res) => controller.bulkLink(req, res));
router.post("/links/bulk-unlink", canManage, (req, res) => controller.bulkUnlink(req, res));
router.patch("/links/:userId", canManage, (req, res) => controller.updateLink(req, res));
router.delete("/links/:userId", canManage, (req, res) => controller.deleteLink(req, res));

export default router;
