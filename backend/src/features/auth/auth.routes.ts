import { schoolStatus } from "./school-status";
import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();
router.get("/school-status", schoolStatus);

router.post("/login", (req, res) => authController.login(req, res));
router.post("/logout", (req, res) => authController.logout(req, res));
router.post("/forgot-password", (req, res) => authController.forgotPassword(req, res));
router.post("/reset-password", (req, res) => authController.resetPassword(req, res));

export default router;
