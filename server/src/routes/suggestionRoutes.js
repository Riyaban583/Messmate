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

const router = express.Router();

router.get("/", getSuggestions);
router.post("/", protect, submitSuggestion);
router.post("/:id/vote", protect, voteSuggestion);
router.put("/:id", protect, restrictTo("admin"), updateSuggestionStatus);
router.put("/admin/:id", protect, restrictTo("admin"), updateSuggestionStatus);
router.delete("/:id", protect, restrictTo("admin"), deleteSuggestion);
router.delete("/admin/:id", protect, restrictTo("admin"), deleteSuggestion);

export default router;
