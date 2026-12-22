import express from "express";
import {
  acceptComplaint,
  getStaffComplaintById,
  getStaffComplaintsList,
  getStaffDashboardStats,
  submitComplaintResolution,
  updateComplaintProgress,
} from "../controllers/staffController.js";
import { getTodayMenu, getWeeklyMenu } from "../controllers/menuController.js";
import { protect } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/roleMiddleware.js";
import { uploadEvidenceFiles } from "../middleware/evidenceUpload.js";

const router = express.Router();

router.use(protect, restrictTo("staff"));

router.get("/stats", getStaffDashboardStats);
router.get("/complaints", getStaffComplaintsList);
router.get("/complaints/:id", getStaffComplaintById);
router.post("/complaints/:id/accept", acceptComplaint);
router.put("/complaints/:id/progress", updateComplaintProgress);
router.post("/complaints/:id/resolve", uploadEvidenceFiles, submitComplaintResolution);

// Read-only mess menu routes for staff
router.get("/menu/today", getTodayMenu);
router.get("/menu", getWeeklyMenu);

export default router;
