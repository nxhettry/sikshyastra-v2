import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { rbacController } from "./rbac.controller";

const router = Router();
router.use(authenticate);

router.get("/permissions", (req, res) => rbacController.getRolePermissionMatrix(req, res));
router.put("/permissions", (req, res) => rbacController.updateRolePermissions(req, res));

export default router;
