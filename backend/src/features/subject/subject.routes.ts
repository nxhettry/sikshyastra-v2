import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { subjectController } from "./subject.controller";

const router = Router();
router.use(authenticate);

router.post("/", (req, res) => subjectController.createSubject(req, res));
router.post("/bulk", (req, res) => subjectController.bulkCreateSubjects(req, res));
router.get("/", (req, res) => subjectController.getSubjects(req, res));
router.get("/:subjectId", (req, res) => subjectController.getSubjectById(req, res));
router.put("/:subjectId", (req, res) => subjectController.updateSubject(req, res));
router.delete("/:subjectId", (req, res) => subjectController.deleteSubject(req, res));

export default router;