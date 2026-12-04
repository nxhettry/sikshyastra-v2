import { Router } from "express";
import { authenticate, requirePermission } from "../../lib/middleware/authenticate";
import { examController } from "./exam.controller";
import { examSymbolController } from "./exam-symbol.controller";

const examRouter = Router();
examRouter.use(authenticate);

examRouter.get("/", (req, res) => examController.listExams(req, res));
examRouter.post("/", (req, res) => examController.createExam(req, res));
// Static sub-paths must precede the `/:examId` param route so they aren't
// swallowed as an examId.
examRouter.get("/assignments/mine", (req, res) =>
  examController.listMyAssignments(req, res)
);
// Finalized exam timetables, scoped to the viewer's classes.
examRouter.get("/routines", (req, res) => examController.listExamRoutines(req, res));
// Self-service: students view own published results.
examRouter.get("/me/results", (req, res) => examController.getMyResults(req, res));
examRouter.get("/student/:studentId", (req, res) => examController.getStudentExams(req, res));
// Symbol-number scheme is per-schoolId+examType, not per-exam — static path
// ahead of /:examId for the same reason as the others above.
examRouter.get(
  "/symbol-scheme/:examType",
  requirePermission("exams:manage"),
  (req, res) => examSymbolController.getScheme(req, res)
);
examRouter.put(
  "/symbol-scheme",
  requirePermission("exams:manage"),
  (req, res) => examSymbolController.upsertScheme(req, res)
);
examRouter.get("/:examId", (req, res) => examController.getExam(req, res));
examRouter.get("/:examId/retake-candidates", (req, res) => examController.getRetakeCandidates(req, res));
examRouter.post("/:examId/retakes", (req, res) => examController.createRetake(req, res));
examRouter.get("/:examId/best-results", (req, res) => examController.getBestResults(req, res));
examRouter.put("/:examId", (req, res) => examController.updateExam(req, res));
examRouter.delete("/:examId", (req, res) => examController.deleteExam(req, res));

examRouter.post("/:examId/draft", (req, res) => examController.saveDraft(req, res));
examRouter.post("/:examId/finalize", (req, res) => examController.finalize(req, res));
examRouter.post("/:examId/complete", (req, res) => examController.markCompleted(req, res));
examRouter.post("/:examId/publish", (req, res) => examController.publishResults(req, res));
examRouter.post("/:examId/result-entry", (req, res) =>
  examController.toggleResultEntry(req, res)
);
examRouter.get("/:examId/versions", (req, res) => examController.listVersions(req, res));
examRouter.get("/:examId/audit-logs", (req, res) => examController.listAuditLogs(req, res));

examRouter.get("/:examId/assignments", (req, res) =>
  examController.listAssignments(req, res)
);
examRouter.get("/:examId/assignments/suggestions", (req, res) =>
  examController.listAssignmentSuggestions(req, res)
);
examRouter.post("/:examId/assignments", (req, res) =>
  examController.upsertAssignments(req, res)
);
examRouter.patch("/:examId/assignments/:assignmentId", (req, res) =>
  examController.updateAssignment(req, res)
);
examRouter.post("/:examId/assignments/:assignmentId/status", (req, res) =>
  examController.updateAssignmentStatus(req, res)
);

examRouter.get("/:examId/results", (req, res) => examController.listResults(req, res));
examRouter.post("/:examId/results", (req, res) => examController.upsertResults(req, res));
examRouter.post("/:examId/results/unlock", (req, res) =>
  examController.unlockResults(req, res)
);

examRouter.get("/:examId/symbol-numbers", (req, res) => examSymbolController.list(req, res));
examRouter.post(
  "/:examId/symbol-numbers",
  requirePermission("exams:manage"),
  (req, res) => examSymbolController.generate(req, res)
);

export default examRouter;
