import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { userController } from "./user.controller";

const router = Router();
router.use(authenticate);

router.get("/me", (req, res) => userController.getCurrentUser(req, res));
router.post("/change-password", (req, res) => userController.changePassword(req, res));
router.post("/forget-password", (req, res) => userController.forgetPassword(req, res));
// Bulk teacher upload — must be before /:userId param routes
router.post("/bulk/validate", (req, res) => userController.validateBulkTeachers(req, res));
router.post("/bulk/commit", (req, res) => userController.commitBulkTeachers(req, res));
router.post("/", (req, res) => userController.createUser(req, res));
router.get("/", (req, res) => userController.getUsers(req, res));
router.patch("/:userId", (req, res) => userController.updateUser(req, res));
router.delete("/:userId", (req, res) => userController.deleteUser(req, res));
router.post("/:userId/credentials", (req, res) => userController.createCredentials(req, res));
router.post("/:userId/reset-password", (req, res) => userController.resetPassword(req, res));

export default router;
