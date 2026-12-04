import { Router } from "express";
import { authenticate, requireFeature } from "../../lib/middleware/authenticate";
import { syllabusController } from "./syllabus.controller";
import { courseProgressController } from "./course-progress.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("syllabus_management"));

router.get("/me/progress", (req, res) => courseProgressController.getMyProgress(req, res));
router.post("/", (req, res) => syllabusController.createSyllabus(req, res));
router.get("/", (req, res) => syllabusController.getSyllabi(req, res));
router.put("/:syllabusId", (req, res) => syllabusController.updateSyllabus(req, res));
router.delete("/:syllabusId", (req, res) => syllabusController.deleteSyllabus(req, res));

export default router;
