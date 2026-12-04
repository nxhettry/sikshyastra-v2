import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { courseController } from "./course.controller";

// School-side course management — only reachable when the school's own
// course_structure_management feature is enabled (a platform admin toggle;
// see feature.config.ts). A school with the flag off still keeps using its
// auto-created default Course transparently, it just can't see or edit it.
const router = Router();
router.use(authenticate);
router.use(requireFeature("course_structure_management"));

router.get("/", (req, res) => courseController.getCourses(req, res));
router.post("/", requirePermission("classes:manage"), (req, res) => courseController.createCourse(req, res));
router.put("/:courseId", requirePermission("classes:manage"), (req, res) => courseController.updateCourse(req, res));
router.patch("/:courseId/levels/:classId", requirePermission("classes:manage"), (req, res) =>
  courseController.renameLevel(req, res),
);
router.delete("/:courseId", requirePermission("classes:manage"), (req, res) =>
  courseController.deleteCourse(req, res),
);

export default router;
