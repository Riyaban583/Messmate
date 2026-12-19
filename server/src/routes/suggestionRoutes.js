import express from "express";
import {
  getSuggestions,
  submitSuggestion,
  voteSuggestion,
  updateSuggestionStatus,
  deleteSuggestion,
} from "../controllers/suggestionController.js";
import { protect } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/roleMiddleware.js";
import { uploadEvidenceFiles } from "../middleware/evidenceUpload.js";

const router = express.Router();

router.get("/", protect, getSuggestions);
router.post("/", protect, restrictTo("student"), uploadEvidenceFiles, submitSuggestion);
router.post("/:id/vote", protect, restrictTo("student"), voteSuggestion);
router.put("/:id", protect, restrictTo("admin"), updateSuggestionStatus);
router.put("/admin/:id", protect, restrictTo("admin"), updateSuggestionStatus);
router.delete("/:id", protect, restrictTo("admin"), deleteSuggestion);
router.delete("/admin/:id", protect, restrictTo("admin"), deleteSuggestion);

export default router;
