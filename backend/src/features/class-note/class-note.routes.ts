import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { classNoteController } from "./class-note.controller";

const router = Router();
router.use(authenticate);

router.get("/", (req, res) => classNoteController.list(req, res));
router.post("/", (req, res) => classNoteController.create(req, res));
router.get("/:id", (req, res) => classNoteController.getById(req, res));
router.put("/:id", (req, res) => classNoteController.update(req, res));
router.delete("/:id", (req, res) => classNoteController.delete(req, res));

export default router;
