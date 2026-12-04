import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { studentRecordsController } from "./student-records.controller";

const studentRecordsRouter = Router();
studentRecordsRouter.use(authenticate);

studentRecordsRouter.get("/", (req, res) =>
  studentRecordsController.listStudentRecords(req, res),
);
studentRecordsRouter.post("/", (req, res) =>
  studentRecordsController.createStudentRecord(req, res),
);
// Static sub-paths before /:studentId so Express doesn't swallow them as a param.
studentRecordsRouter.get("/me", (req, res) =>
  studentRecordsController.getMyRecord(req, res),
);
studentRecordsRouter.patch("/me/photo", (req, res) =>
  studentRecordsController.updateMyPhoto(req, res),
);
// Static /bulk/* paths must be registered before the /:studentId param routes
// so Express does not capture "bulk" as a studentId.
studentRecordsRouter.post("/bulk/validate", (req, res) =>
  studentRecordsController.validateBulkStudents(req, res),
);
studentRecordsRouter.post("/bulk/commit", (req, res) =>
  studentRecordsController.commitBulkStudents(req, res),
);
studentRecordsRouter.post("/bulk/reset-passwords", (req, res) =>
  studentRecordsController.bulkResetPasswords(req, res),
);
studentRecordsRouter.get("/:studentId", (req, res) =>
  studentRecordsController.getStudentRecord(req, res),
);
studentRecordsRouter.put("/:studentId", (req, res) =>
  studentRecordsController.updateStudentRecord(req, res),
);
studentRecordsRouter.delete("/:studentId", (req, res) =>
  studentRecordsController.deleteStudentRecord(req, res),
);
studentRecordsRouter.post("/:studentId/documents", (req, res) =>
  studentRecordsController.addStudentDocument(req, res),
);
studentRecordsRouter.post("/:studentId/timeline", (req, res) =>
  studentRecordsController.addTimelineEntry(req, res),
);
studentRecordsRouter.get("/:studentId/optional-subjects", (req, res) =>
  studentRecordsController.getOptionalSubjects(req, res),
);
studentRecordsRouter.put("/:studentId/optional-subjects", (req, res) =>
  studentRecordsController.setOptionalSubjects(req, res),
);

export default studentRecordsRouter;
