import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { noticeController } from "./notice.controller";

const router = Router();
router.use(authenticate);

router.get("/", (req, res) => noticeController.getNotices(req, res));
router.post("/", (req, res) => noticeController.createNotice(req, res));
router.get("/:id", (req, res) => noticeController.getNoticeById(req, res));
router.put("/:id", (req, res) => noticeController.updateNotice(req, res));
router.delete("/:id", (req, res) => noticeController.deleteNotice(req, res));
router.patch("/:id/pin", (req, res) => noticeController.togglePinNotice(req, res));

export default router;
