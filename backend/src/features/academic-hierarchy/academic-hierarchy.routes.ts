import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { academicHierarchyController } from "./academic-hierarchy.controller";

const academicHierarchyRouter = Router();
academicHierarchyRouter.use(authenticate);

academicHierarchyRouter.post("/diff", (req, res) =>
  academicHierarchyController.diffMissingHierarchy(req, res),
);
academicHierarchyRouter.post("/resolve", (req, res) =>
  academicHierarchyController.resolveMissingHierarchy(req, res),
);

export default academicHierarchyRouter;
