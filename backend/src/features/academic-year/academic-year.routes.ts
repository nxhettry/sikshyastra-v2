import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { academicYearController } from "./academic-year.controller";

const router = Router();
router.use(authenticate);

router.post("/", (req, res) => academicYearController.createAcademicYear(req, res));
router.get("/", (req, res) => academicYearController.getAcademicYears(req, res));
router.put("/:id", (req, res) => academicYearController.updateAcademicYear(req, res));
router.delete("/:id", (req, res) => academicYearController.deleteAcademicYear(req, res));

export default router;
