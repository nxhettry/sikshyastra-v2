import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { batchController } from "./batch.controller";

const router = Router();
router.use(authenticate);

router.get("/", (req, res) => batchController.getBatches(req, res));
router.post("/", (req, res) => batchController.createBatch(req, res));
router.put("/:batchId", (req, res) => batchController.updateBatch(req, res));
router.delete("/:batchId", (req, res) => batchController.deleteBatch(req, res));

export default router;
