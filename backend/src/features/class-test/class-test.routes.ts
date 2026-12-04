import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { classTestController } from "./class-test.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("class_test_management"));

// Static sub-paths ahead of /:classTestId so they aren't swallowed as an id.
router.get("/me/results", (req, res) => classTestController.getMyResults(req, res));

router.get(
  "/",
  requirePermission("class_tests:view", "class_tests:view_own", "class_tests:manage", "class_tests:enter_marks"),
  (req, res) => classTestController.list(req, res)
);
router.post("/", requirePermission("class_tests:manage"), (req, res) =>
  classTestController.create(req, res)
);

router.get(
  "/:classTestId",
  requirePermission("class_tests:view", "class_tests:view_own", "class_tests:manage", "class_tests:enter_marks"),
  (req, res) => classTestController.getById(req, res)
);
router.put("/:classTestId", requirePermission("class_tests:manage"), (req, res) =>
  classTestController.update(req, res)
);
router.delete("/:classTestId", requirePermission("class_tests:manage"), (req, res) =>
  classTestController.delete(req, res)
);
router.post("/:classTestId/publish", requirePermission("class_tests:manage"), (req, res) =>
  classTestController.publish(req, res)
);

router.get(
  "/:classTestId/roster",
  requirePermission("class_tests:manage", "class_tests:enter_marks"),
  (req, res) => classTestController.getRoster(req, res)
);
router.post(
  "/:classTestId/results",
  requirePermission("class_tests:manage", "class_tests:enter_marks"),
  (req, res) => classTestController.upsertResults(req, res)
);

export default router;
