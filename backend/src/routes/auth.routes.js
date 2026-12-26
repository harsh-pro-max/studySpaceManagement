import express from "express";
import { login, logout, checkAuth, changePassword, registerStudentRequest } from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/register", registerStudentRequest);
router.post("/logout", logout);
router.get("/check", protect, checkAuth);
router.put("/change-password", protect, changePassword);

export default router;