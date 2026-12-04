import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { scheduleController } from "./schedule.controller";

const router = Router();
router.use(authenticate);

// Teacher-wise schedule authoring is retired: schedules are now created
// class-wise (see the routine feature) and a teacher's timetable is derived
// from those class routines. Only read paths remain, and the teacher-scoped
// reads are served from the routine grid (see scheduleService.getSchedules).
router.get("/", (req, res) => scheduleController.getSchedules(req, res));
router.get("/teacher", (req, res) => scheduleController.getMySchedules(req, res));
// Must be before /:scheduleId so Express does not treat "teacher"/"class" as a schedule UUID
router.get("/class/:classId", (req, res) => scheduleController.getClassTimetable(req, res));
router.get("/:scheduleId", (req, res) => scheduleController.getScheduleById(req, res));

export default router;
