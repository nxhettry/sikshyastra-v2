import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { printPreferenceController } from "./print-preference.controller";

const router = Router();
router.use(authenticate);

router.get("/", (req, res) => printPreferenceController.list(req, res));
router.get("/:docKind", (req, res) => printPreferenceController.getByDocKind(req, res));
router.put("/:docKind", (req, res) => printPreferenceController.setByDocKind(req, res));

export default router;
