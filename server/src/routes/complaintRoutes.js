import express from "express";
import {
  approveComplaintResolution,
  assignComplaintToStaff,
  deleteComplaint,
  getAdminComplaints,
  getMyComplaints,
  getPendingApprovals,
  getStudentComplaintById,
  rejectComplaintResolution,
  submitComplaint,
  updateComplaintStatus,
} from "../controllers/complaintController.js";
import { protect } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/roleMiddleware.js";
import { uploadEvidenceFiles } from "../middleware/evidenceUpload.js";

const router = express.Router();

// Student routes
router.post("/", protect, restrictTo("student"), uploadEvidenceFiles, submitComplaint);
router.get("/my", protect, restrictTo("student"), getMyComplaints);

// Admin complaint & approval routes (must precede /:id wildcard)
router.get("/pending-approvals", protect, restrictTo("admin"), getPendingApprovals);
router.get("/", protect, restrictTo("admin"), getAdminComplaints);
router.get("/admin", protect, restrictTo("admin"), getAdminComplaints);
router.put("/:id/assign", protect, restrictTo("admin"), assignComplaintToStaff);
router.put("/:id/approve", protect, restrictTo("admin"), approveComplaintResolution);
router.put("/:id/reject", protect, restrictTo("admin"), rejectComplaintResolution);
router.put("/:id/status", protect, restrictTo("admin"), updateComplaintStatus);
router.put("/admin/:id/status", protect, restrictTo("admin"), updateComplaintStatus);
router.delete("/:id", protect, restrictTo("admin"), deleteComplaint);

// Single student complaint details
router.get("/:id", protect, restrictTo("student"), getStudentComplaintById);

export default router;
