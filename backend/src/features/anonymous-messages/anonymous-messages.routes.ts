import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { anonymousMessagesController } from "./anonymous-messages.controller";

const router = Router();
router.use(authenticate);

router.post("/", (req, res) => anonymousMessagesController.submit(req, res));
router.get("/", (req, res) => anonymousMessagesController.list(req, res));
router.get("/mine", (req, res) => anonymousMessagesController.listMine(req, res));
router.post("/:id/replies", (req, res) => anonymousMessagesController.reply(req, res));
router.patch("/:id/read", (req, res) => anonymousMessagesController.markRead(req, res));

export default router;
