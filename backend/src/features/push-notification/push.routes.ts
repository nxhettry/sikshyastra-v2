import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { pushController } from "./push.controller";

const router = Router();
router.use(authenticate);

router.get("/public-key", (req, res) => pushController.getPublicKey(req, res));
router.post("/subscriptions", (req, res) => pushController.subscribe(req, res));
router.delete("/subscriptions", (req, res) => pushController.unsubscribe(req, res));

export default router;
