import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { fiscalYearController } from "./fiscal-year.controller";

// School-side, read-only: lets the school's own accounting/reports UI show
// which fiscal year is active. Creating/editing/closing a fiscal year is
// platform-admin-only (see platform.routes.ts) — a school never manages its
// own fiscal calendar directly.
const router = Router();
router.use(authenticate);

router.get("/", (req, res) => fiscalYearController.getFiscalYears(req, res));
router.get("/current", (req, res) => fiscalYearController.getCurrentFiscalYear(req, res));

export default router;
