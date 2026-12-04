import { Router } from "express";
import { authenticate, requireFeature, requirePermission } from "../../lib/middleware/authenticate";
import { departmentController } from "./department.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("staff_departments"));
router.use(requirePermission("users:manage"));

router.post("/", (req, res) => departmentController.createDepartment(req, res));
router.get("/", (req, res) => departmentController.getDepartments(req, res));
router.get("/:id", (req, res) => departmentController.getDepartmentById(req, res));
router.put("/:id", (req, res) => departmentController.updateDepartment(req, res));
router.delete("/:id", (req, res) => departmentController.deleteDepartment(req, res));

export default router;
