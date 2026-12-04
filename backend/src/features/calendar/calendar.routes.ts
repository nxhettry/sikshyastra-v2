import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { calendarController } from "./calendar.controller";

// Every signed-in role reads the calendar; editing it sits with whoever
// manages notices (mirrors the admin "School Calendar" section gate).
const MANAGE = requirePermission("notices:manage");

const router = Router();
router.use(authenticate);

router.get("/", (req, res) => calendarController.list(req, res));
router.post("/", MANAGE, (req, res) => calendarController.create(req, res));
router.post("/bulk", MANAGE, (req, res) => calendarController.bulkCreate(req, res));
router.put("/:id", MANAGE, (req, res) => calendarController.update(req, res));
router.delete("/:id", MANAGE, (req, res) => calendarController.delete(req, res));

export default router;
