import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { academicTermController } from "./academic-term.controller";

// Terms are read by anyone who has to pick one (admission, rollover,
// exams), so reads only need a session. Changing which term is running is
// an academic-structure change, same bar as the rest of it.
const router = Router();
router.use(authenticate);

router.get("/year/:academicYearId", (req, res) => academicTermController.listByYear(req, res));
router.get("/:id", (req, res) => academicTermController.getById(req, res));
router.patch("/:id/status", requirePermission("classes:manage"), (req, res) =>
  academicTermController.setStatus(req, res),
);

export default router;
