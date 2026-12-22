import mongoose from "mongoose";

const mediaItemSchema = new mongoose.Schema(
  {
    path: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
    type: { type: String, enum: ["image", "video"], required: true },
  },
  { _id: false }
);

const progressUpdateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, required: true },
    updatedById: { type: String, required: true },
    updatedByName: { type: String, required: true },
    updatedByRole: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    roomNumber: { type: String, default: "N/A" },
    category: {
      type: String,
      enum: [
        "Food Quality",
        "Food Hygiene",
        "Hygiene",
        "Water Issues",
        "Cleaning",
        "Mess Infrastructure",
        "Infrastructure",
        "Taste",
        "Food Quantity",
        "Quantity",
        "Staff Behavior",
        "Timing",
        "Other",
      ],
      required: true,
    },
    meal: {
      type: String,
      enum: ["Breakfast", "Lunch", "Snacks", "Dinner", "General"],
      default: "General",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Under Review",
        "In Progress",
        "RESOLVED_PENDING_APPROVAL",
        "Resolved",
        "Reopened",
        "Rejected",
      ],
      default: "Pending",
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    adminResponse: { type: String, default: "" },
    resolvedAt: { type: Date },
    isAnonymous: { type: Boolean, default: false },
    evidence: { type: [mediaItemSchema], default: [] },

    // Staff & Resolution Workflow Fields
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acceptedAt: { type: Date, default: null },
    progressUpdates: { type: [progressUpdateSchema], default: [] },
    resolutionDescription: { type: String, default: "", maxlength: 1000 },
    resolutionMedia: { type: [mediaItemSchema], default: [] },
    resolutionSubmittedAt: { type: Date, default: null },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ assignedStaff: 1, status: 1 });
complaintSchema.index({ userId: 1, createdAt: -1 });

export const Complaint = mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);
