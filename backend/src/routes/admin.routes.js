import express from "express";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateBody, admissionSchema } from "../middleware/admission.validator.js";
import {
  registerStudent,
  getDashboardStats,
  getPendingRequests,
  getSeatLayout,
  getExpiringMemberships,
  renewMembership,
  updateMembershipSeat,
  checkInStudent,
  checkOutStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  resetStudentPassword,
  registerStaff,
  getAllStaff,
  deleteStaff,
  getAllShifts,
  createShift,
  updateShift,
  deleteShift,
  updateStudentStatus,
  admitPendingStudent,
} from "../controllers/admin.controller.js";
import {
  updateContent,
  addNotice,
  deleteNotice,
  uploadGalleryImage,
  deleteGalleryImage,
} from "../controllers/content.controller.js";
import { getSettings, updateTotalSeats, updateWifiSettings } from "../controllers/settings.controller.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

// Every route here is admin-only
router.use(protect, authorizeRoles("admin"));

router.get("/dashboard-stats", getDashboardStats);
router.get("/pending-requests", getPendingRequests);
router.get("/students", getAllStudents);
router.get("/students/:studentId", getStudentById);
router.put("/students/:studentId", updateStudent);
router.delete("/students/:studentId", deleteStudent);
router.post("/students/:studentId/reset-password", resetStudentPassword);
router.post("/students/register", validateBody(admissionSchema), registerStudent);
router.post("/students/admit-pending/:studentId", validateBody(admissionSchema), admitPendingStudent);
router.get("/seats", getSeatLayout);
router.get("/shifts", getAllShifts);
router.post("/shifts", createShift);
router.put("/shifts/:shiftId", updateShift);
router.delete("/shifts/:shiftId", deleteShift);
router.get("/memberships/expiring", getExpiringMemberships);
router.post("/memberships/:membershipId/renew", renewMembership);
router.patch("/memberships/:membershipId/update-seat", updateMembershipSeat);
router.post("/attendance/check-in/:studentId", checkInStudent);
router.post("/attendance/check-out/:studentId", checkOutStudent);
router.patch("/students/:studentId/status", updateStudentStatus);

// Homepage content management (name, tagline, features, gallery, notices)
router.put("/content", updateContent);
router.post("/content/notices", addNotice);
router.delete("/content/notices/:noticeId", deleteNotice);
router.post("/content/gallery", upload.single("image"), uploadGalleryImage);
router.delete("/content/gallery/:imageId", deleteGalleryImage);

// Library-wide settings (currently: total seat capacity, wifi)
router.get("/settings", getSettings);
router.put("/settings/seats", updateTotalSeats);
router.put("/settings/wifi", updateWifiSettings);

// Staff account management
router.post("/staff/register", registerStaff);
router.get("/staff", getAllStaff);
router.delete("/staff/:staffId", deleteStaff);

export default router;