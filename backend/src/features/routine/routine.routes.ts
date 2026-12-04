import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { routineController } from "./routine.controller";

// Class-owned routine grid — reuses the existing schedule:view/schedule:manage
// permissions (same surface as the teacher duty schedule; see
// docs/dates-routine-exams-DESIGN.md §4). No separate feature flag: a school
// that can see "Duty Schedule" at all can use this too.
const router = Router();
router.use(authenticate);

router.get("/", requirePermission("schedule:view"), (req, res) => routineController.getRoutine(req, res));
router.post("/", requirePermission("schedule:manage"), (req, res) => routineController.ensureRoutine(req, res));

// Derived teacher timetables. `/teacher/me` is any authenticated teacher's own
// (no extra permission); `/teacher/:teacherId` is the admin view. Declared
// before "/:routineId" so "teacher" is never read as a routine id.
router.get("/teacher/me", (req, res) => routineController.getMyTimetable(req, res));
router.get("/teacher/:teacherId", requirePermission("schedule:view"), (req, res) =>
  routineController.getTeacherTimetable(req, res)
);

router.get("/:routineId", requirePermission("schedule:view"), (req, res) =>
  routineController.getRoutineById(req, res)
);
router.put("/:routineId", requirePermission("schedule:manage"), (req, res) =>
  routineController.updateRoutine(req, res)
);

router.post("/:routineId/slots", requirePermission("schedule:manage"), (req, res) =>
  routineController.createSlot(req, res)
);
router.patch("/:routineId/slots/:slotId", requirePermission("schedule:manage"), (req, res) =>
  routineController.updateSlot(req, res)
);
router.get("/:routineId/slots/:slotId/delete-preview", requirePermission("schedule:manage"), (req, res) =>
  routineController.previewSlotDelete(req, res)
);
router.delete("/:routineId/slots/:slotId", requirePermission("schedule:manage"), (req, res) =>
  routineController.deleteSlot(req, res)
);

router.put("/:routineId/periods", requirePermission("schedule:manage"), (req, res) =>
  routineController.upsertPeriods(req, res)
);
router.post("/:routineId/copy", requirePermission("schedule:manage"), (req, res) =>
  routineController.copyDay(req, res)
);

export default router;
