import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { classController } from "./class.controller";

const router = Router();
router.use(authenticate);

router.post("/bulk", (req, res) => classController.createManyClasses(req, res));
router.post("/", (req, res) => classController.createClass(req, res));
router.get("/", (req, res) => classController.getClasses(req, res));
router.get("/:classId", (req, res) => classController.getClassById(req, res));
router.put("/:classId", (req, res) => classController.updateClass(req, res));
router.delete("/:classId", (req, res) => classController.deleteClass(req, res));

export default router;
