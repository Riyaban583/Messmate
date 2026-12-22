import express from "express";
import {
  createStaff,
  getStaffComplaints,
  getStaffList,
  updateStaff,
  updateStaffStatus,
} from "../controllers/staffManagementController.js";
import { protect } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, restrictTo("admin"));

router.get("/", getStaffList);
router.post("/", createStaff);
router.put("/:id", updateStaff);
router.patch("/:id/status", updateStaffStatus);
router.get("/:id/complaints", getStaffComplaints);

export default router;
