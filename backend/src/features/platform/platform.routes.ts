import { Router } from "express";
import { platformAuthenticate } from "../../lib/middleware/platform-authenticate";
import { platformAuthController } from "./platform-auth.controller";
import { platformCourseController } from "./platform-course.controller";
import { platformFiscalYearController } from "./platform-fiscal-year.controller";
import { platformSchoolsController } from "./platform-schools.controller";

const router = Router();

router.post("/auth/login", (req, res) => platformAuthController.login(req, res));
router.post("/auth/logout", (req, res) => platformAuthController.logout(req, res));

router.get("/schools", platformAuthenticate, (req, res) =>
  platformSchoolsController.listSchools(req, res)
);
router.post("/schools", platformAuthenticate, (req, res) =>
  platformSchoolsController.createSchool(req, res)
);
router.get("/schools/:id", platformAuthenticate, (req, res) =>
  platformSchoolsController.getSchool(req, res)
);
router.patch("/schools/:id", platformAuthenticate, (req, res) =>
  platformSchoolsController.updateSchool(req, res)
);
router.post("/schools/:id/archive", platformAuthenticate, (req, res) =>
  platformSchoolsController.archiveSchool(req, res)
);
router.post("/schools/:id/restore", platformAuthenticate, (req, res) =>
  platformSchoolsController.restoreSchool(req, res)
);
router.delete("/schools/:id", platformAuthenticate, (req, res) =>
  platformSchoolsController.hardDeleteSchool(req, res)
);
router.get("/schools/:id/staff", platformAuthenticate, (req, res) =>
  platformSchoolsController.listStaff(req, res)
);
router.post("/schools/:id/staff/:userId/reset-password", platformAuthenticate, (req, res) =>
  platformSchoolsController.resetStaffPassword(req, res)
);
router.post("/schools/:id/attendance-device-secret", platformAuthenticate, (req, res) =>
  platformSchoolsController.rotateAttendanceDeviceSecret(req, res)
);
router.get("/schools/:id/features", platformAuthenticate, (req, res) =>
  platformSchoolsController.getFeatures(req, res)
);
router.put("/schools/:id/features", platformAuthenticate, (req, res) =>
  platformSchoolsController.updateFeatures(req, res)
);

router.get("/schools/:id/fiscal-years", platformAuthenticate, (req, res) =>
  platformFiscalYearController.list(req, res)
);
router.post("/schools/:id/fiscal-years", platformAuthenticate, (req, res) =>
  platformFiscalYearController.create(req, res)
);
router.patch("/schools/:id/fiscal-years/:fiscalYearId", platformAuthenticate, (req, res) =>
  platformFiscalYearController.update(req, res)
);
router.post("/schools/:id/fiscal-years/:fiscalYearId/set-current", platformAuthenticate, (req, res) =>
  platformFiscalYearController.setCurrent(req, res)
);
router.post("/schools/:id/fiscal-years/:fiscalYearId/close", platformAuthenticate, (req, res) =>
  platformFiscalYearController.close(req, res)
);
router.get(
  "/schools/:id/fiscal-years/:fiscalYearId/carry-forward-preview",
  platformAuthenticate,
  (req, res) => platformFiscalYearController.previewCarryForward(req, res)
);
router.post(
  "/schools/:id/fiscal-years/:fiscalYearId/carry-forward",
  platformAuthenticate,
  (req, res) => platformFiscalYearController.applyCarryForward(req, res)
);

router.get("/schools/:id/courses", platformAuthenticate, (req, res) => platformCourseController.list(req, res));
router.post("/schools/:id/courses", platformAuthenticate, (req, res) => platformCourseController.create(req, res));
router.patch("/schools/:id/courses/:courseId", platformAuthenticate, (req, res) =>
  platformCourseController.update(req, res)
);
router.patch("/schools/:id/courses/:courseId/levels/:classId", platformAuthenticate, (req, res) =>
  platformCourseController.renameLevel(req, res)
);
router.delete("/schools/:id/courses/:courseId", platformAuthenticate, (req, res) =>
  platformCourseController.remove(req, res)
);

export default router;
