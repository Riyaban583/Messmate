import express from "express";
import { submitComplaint, getMyComplaints, getAdminComplaints, updateComplaintStatus, deleteComplaint } from "../controllers/complaintController.js";
import { protect } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/roleMiddleware.js";
import { uploadEvidenceFiles } from "../middleware/evidenceUpload.js";

const router = express.Router();

router.post("/", protect, restrictTo("student"), uploadEvidenceFiles, submitComplaint);
router.get("/my", protect, restrictTo("student"), getMyComplaints);
router.get("/", protect, restrictTo("admin"), getAdminComplaints);
router.get("/admin", protect, restrictTo("admin"), getAdminComplaints);
router.put("/:id/status", protect, restrictTo("admin"), updateComplaintStatus);
router.put("/admin/:id/status", protect, restrictTo("admin"), updateComplaintStatus);
router.delete("/:id", protect, restrictTo("admin"), deleteComplaint);

export default router;
