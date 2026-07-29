import express from "express";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";
import {
  getProfile,
  getDigitalId,
  getMembershipStatus,
  getPaymentHistory,
  getWifiInfo,
} from "../controllers/student.controller.js";
import {
  getCalendarMonth,
  getStreak,
  resetStreak,
  logStudyMinutes,
  getMyStudyStats,
  markDateStudied,
  getRecentDays,
  getWeeklyStats,
  getMonthlySummary,
  getTodosForDate,
  addTodo,
  toggleTodo,
  deleteTodo,
} from "../controllers/studylog.controller.js";

const router = express.Router();

router.use(protect, authorizeRoles("student"));

router.get("/profile", getProfile);
router.get("/digital-id", getDigitalId);
router.get("/membership-status", getMembershipStatus);
router.get("/payment-history", getPaymentHistory);
router.get("/wifi-info", getWifiInfo);

router.get("/calendar", getCalendarMonth);
router.get("/streak", getStreak);
router.post("/streak/reset", resetStreak);
router.post("/study-session", logStudyMinutes);
router.get("/study-stats", getMyStudyStats);
router.get("/recent-days", getRecentDays);
router.post("/mark-day/:date", markDateStudied);
router.get("/weekly-stats", getWeeklyStats);
router.get("/monthly-summary", getMonthlySummary);
router.get("/todos/:date", getTodosForDate);
router.post("/todos/:date", addTodo);
router.put("/todos/:date/:todoId", toggleTodo);
router.delete("/todos/:date/:todoId", deleteTodo);

export default router;