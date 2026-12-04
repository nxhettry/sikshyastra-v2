import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { homeworkController } from "./homework.controller";

const router = Router();
router.use(authenticate);

router.post("/", (req, res) => homeworkController.createHomework(req, res));
router.get("/", (req, res) => homeworkController.getHomeworks(req, res));
router.get("/my", (req, res) => homeworkController.getMyHomeworks(req, res));
router.get("/:id", (req, res) => homeworkController.getHomeworkById(req, res));
router.put("/:id", (req, res) => homeworkController.updateHomework(req, res));
router.delete("/:id", (req, res) =>
  homeworkController.deleteHomework(req, res),
);

export default router;
