import { Router } from "express";
import { authenticate, requireFeature } from "../../lib/middleware/authenticate";
import { guardianController } from "./guardian.controller";

const router = Router();
router.use(authenticate);

// Self-service routes for parents — must appear before /:guardianId param route.
router.get("/me/students", (req, res) => guardianController.getMyLinkedStudents(req, res));
router.get("/me/children/:studentUserId/attendance", (req, res) => guardianController.getChildAttendance(req, res));
router.get("/me/children/:studentUserId/account", (req, res) => guardianController.getChildAccount(req, res));
router.get("/me/children/:studentUserId/results", (req, res) => guardianController.getChildResults(req, res));
router.get("/me/children/:studentUserId/homework", (req, res) => guardianController.getChildHomework(req, res));
router.get("/me/children/:studentUserId/courses", requireFeature("syllabus_management"), (req, res) =>
  guardianController.getChildCourses(req, res)
);

router.get("/", (req, res) => guardianController.listGuardians(req, res));
router.post("/", (req, res) => guardianController.createGuardian(req, res));
router.get("/:guardianId", (req, res) => guardianController.getGuardian(req, res));
router.put("/:guardianId", (req, res) => guardianController.updateGuardian(req, res));
router.delete("/:guardianId", (req, res) => guardianController.deleteGuardian(req, res));

export default router;
