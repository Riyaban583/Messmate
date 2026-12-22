import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { removeEvidence, uploadEvidence } from "../services/evidenceStorage.js";
import { notifyUser, notifyUsersByRole } from "../services/notificationService.js";
import {
  validateResolutionSubmission,
  validateStaffProgressUpdate,
} from "../utils/complaintValidation.js";
import { isMissingSchemaError, migrationRequiredMessage } from "../utils/supabaseHelpers.js";
import { enrichAndSignComplaints, normalizeComplaintStatus } from "./complaintController.js";

export const getStaffDashboardStats = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { data, error } = await supabase
      .from("complaints")
      .select("id, status, category, priority, assigned_staff_id, created_at");

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    const rows = data || [];
    const staffId = req.user.id;
    const assignedToMe = rows.filter((c) => c.assigned_staff_id === staffId);

    const statusCount = {
      Pending: 0,
      Accepted: 0,
      "In Progress": 0,
      RESOLVED_PENDING_APPROVAL: 0,
      Resolved: 0,
      Reopened: 0,
    };
    const categoryMap = new Map();

    for (const c of rows) {
      const normalized = normalizeComplaintStatus(c.status);
      if (normalized === "Under Review") {
        statusCount["In Progress"] += 1;
      } else if (statusCount[normalized] !== undefined) {
        statusCount[normalized] += 1;
      }

      if (c.category) {
        categoryMap.set(c.category, (categoryMap.get(c.category) || 0) + 1);
      }
    }

    const inProgressMine = assignedToMe.filter((c) => {
      const st = normalizeComplaintStatus(c.status);
      return st === "Accepted" || st === "In Progress" || st === "Under Review" || st === "Reopened";
    }).length;

    const awaitingApprovalMine = assignedToMe.filter(
      (c) => normalizeComplaintStatus(c.status) === "RESOLVED_PENDING_APPROVAL"
    ).length;

    const approvedMine = assignedToMe.filter(
      (c) => normalizeComplaintStatus(c.status) === "Resolved"
    ).length;

    return res.status(200).json({
      success: true,
      stats: {
        totalComplaints: rows.length,
        totalAssigned: assignedToMe.length,
        pendingComplaints: statusCount.Pending,
        inProgressComplaints: inProgressMine,
        awaitingApproval: awaitingApprovalMine,
        approvedComplaints: approvedMine,
        reopenedComplaints: assignedToMe.filter((c) => normalizeComplaintStatus(c.status) === "Reopened").length,
        statusBreakdown: [
          { name: "Pending", value: statusCount.Pending },
          { name: "Accepted", value: statusCount.Accepted },
          { name: "In Progress", value: statusCount["In Progress"] },
          { name: "Awaiting Approval", value: statusCount.RESOLVED_PENDING_APPROVAL },
          { name: "Approved", value: statusCount.Resolved },
          { name: "Reopened", value: statusCount.Reopened },
        ],
        categoryBreakdown: Array.from(categoryMap.entries()).map(([category, count]) => ({
          category,
          count,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getStaffComplaintsList = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { status, category, scope } = req.query;
    let query = supabase.from("complaints").select("*").order("created_at", { ascending: false });

    if (scope === "mine") {
      query = query.eq("assigned_staff_id", req.user.id);
    } else if (scope === "open") {
      query = query.eq("status", "Pending");
    }

    if (status && status !== "All") {
      query = query.eq("status", status);
    }
    if (category && category !== "All") {
      query = query.eq("category", category);
    }

    const { data, error } = await query;

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    const enriched = await enrichAndSignComplaints(data || []);
    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

export const getStaffComplaintById = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { data: complaint, error } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint ticket not found." });
    }

    const [enriched] = await enrichAndSignComplaints([complaint]);
    return res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

export const acceptComplaint = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { data: existing, error: findError } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      return res.status(500).json({ success: false, message: findError.message });
    }
    if (!existing) {
      return res.status(404).json({ success: false, message: "Complaint ticket not found." });
    }

    const currentStatus = normalizeComplaintStatus(existing.status);
    if (existing.assigned_staff_id && existing.assigned_staff_id !== req.user.id) {
      return res.status(409).json({
        success: false,
        message: "This complaint is already assigned to another staff member.",
      });
    }

    if (currentStatus === "Resolved" || currentStatus === "RESOLVED_PENDING_APPROVAL") {
      return res.status(400).json({
        success: false,
        message: "Cannot accept a complaint that is already submitted or resolved.",
      });
    }

    const now = new Date().toISOString();
    const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];
    const note =
      typeof req.body?.note === "string" && req.body.note.trim()
        ? req.body.note.trim()
        : `${req.user.name} (${req.user.staffRole || "Mess Staff"}) accepted responsibility for this complaint.`;

    const { data: updated, error: updateError } = await supabase
      .from("complaints")
      .update({
        assigned_staff_id: req.user.id,
        status: "Accepted",
        accepted_at: existing.accepted_at || now,
        progress_updates: [
          ...prevUpdates,
          {
            status: "Accepted",
            note,
            updatedBy: req.user.id,
            updatedByName: req.user.name,
            updatedByRole: req.user.staffRole || "Staff",
            updatedAt: now,
          },
        ],
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      if (isMissingSchemaError(updateError)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: updateError.message });
    }

    if (existing.user_id) {
      await notifyUser({
        recipientId: existing.user_id,
        recipientRole: "student",
        type: "COMPLAINT_ACCEPTED",
        title: "Complaint Accepted by Mess Staff",
        message: `${req.user.name} accepted your complaint "${existing.title}".`,
        complaintId: existing.id,
      });
    }

    await notifyUsersByRole("admin", {
      type: "COMPLAINT_ACCEPTED",
      title: "Staff Accepted Complaint",
      message: `${req.user.name} accepted complaint "${existing.title}".`,
      complaintId: existing.id,
    });

    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Complaint accepted.",
      data: enriched,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

export const updateComplaintProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { note, status = "In Progress" } = req.body || {};

    const validationError = validateStaffProgressUpdate({ note, status });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { data: existing, error: findError } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      return res.status(500).json({ success: false, message: findError.message });
    }
    if (!existing) {
      return res.status(404).json({ success: false, message: "Complaint ticket not found." });
    }

    if (existing.assigned_staff_id && existing.assigned_staff_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned staff member can update complaint progress.",
      });
    }

    const currentStatus = normalizeComplaintStatus(existing.status);
    if (currentStatus === "Resolved" || currentStatus === "RESOLVED_PENDING_APPROVAL" || currentStatus === "Rejected") {
      return res.status(400).json({
        success: false,
        message: "Cannot modify progress once resolution has been submitted or finalized.",
      });
    }

    const now = new Date().toISOString();
    const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];

    const { data: updated, error: updateError } = await supabase
      .from("complaints")
      .update({
        assigned_staff_id: existing.assigned_staff_id || req.user.id,
        accepted_at: existing.accepted_at || now,
        status: "In Progress",
        progress_updates: [
          ...prevUpdates,
          {
            status: "In Progress",
            note: note.trim(),
            updatedBy: req.user.id,
            updatedByName: req.user.name,
            updatedByRole: req.user.staffRole || "Staff",
            updatedAt: now,
          },
        ],
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      if (isMissingSchemaError(updateError)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: updateError.message });
    }

    if (existing.user_id) {
      await notifyUser({
        recipientId: existing.user_id,
        recipientRole: "student",
        type: "COMPLAINT_PROGRESS",
        title: "Complaint Work in Progress",
        message: `${req.user.name} updated "${existing.title}": ${note.trim()}`,
        complaintId: existing.id,
      });
    }

    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Progress update saved.",
      data: enriched,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

export const submitComplaintResolution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { resolutionDescription } = req.body || {};
    const files = req.files || [];

    const validationError = validateResolutionSubmission({
      resolutionDescription,
      fileCount: files.length,
    });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { data: existing, error: findError } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      return res.status(500).json({ success: false, message: findError.message });
    }
    if (!existing) {
      return res.status(404).json({ success: false, message: "Complaint ticket not found." });
    }

    if (existing.assigned_staff_id && existing.assigned_staff_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned staff member can submit resolution proof.",
      });
    }

    const currentStatus = normalizeComplaintStatus(existing.status);
    if (currentStatus === "Resolved" || currentStatus === "RESOLVED_PENDING_APPROVAL") {
      return res.status(400).json({
        success: false,
        message: "Resolution proof has already been submitted or approved.",
      });
    }

    const resolutionMedia = await uploadEvidence(files, "resolutions", id);
    const now = new Date().toISOString();
    const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];
    const previousMedia = Array.isArray(existing.resolution_media) ? existing.resolution_media : [];

    // Preserve previous proof items if this was reopened, appending new resolution proof.
    const combinedResolutionMedia = [...previousMedia, ...resolutionMedia];

    const { data: updated, error: updateError } = await supabase
      .from("complaints")
      .update({
        assigned_staff_id: existing.assigned_staff_id || req.user.id,
        accepted_at: existing.accepted_at || now,
        status: "RESOLVED_PENDING_APPROVAL",
        resolution_description: resolutionDescription.trim(),
        resolution_media: combinedResolutionMedia,
        resolution_submitted_at: now,
        rejection_reason: "",
        progress_updates: [
          ...prevUpdates,
          {
            status: "RESOLVED_PENDING_APPROVAL",
            note: `Resolution proof submitted by ${req.user.name}: ${resolutionDescription.trim()}`,
            updatedBy: req.user.id,
            updatedByName: req.user.name,
            updatedByRole: req.user.staffRole || "Staff",
            updatedAt: now,
          },
        ],
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      try {
        await removeEvidence(resolutionMedia);
      } catch (cleanupErr) {
        console.error("[Resolution upload cleanup failed]", cleanupErr);
      }
      if (isMissingSchemaError(updateError)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: updateError.message });
    }

    if (existing.user_id) {
      await notifyUser({
        recipientId: existing.user_id,
        recipientRole: "student",
        type: "RESOLUTION_SUBMITTED",
        title: "Staff Submitted Resolution Proof",
        message: `${req.user.name} submitted resolution proof for "${existing.title}". Awaiting Admin verification.`,
        complaintId: existing.id,
      });
    }

    await notifyUsersByRole("admin", {
      type: "PENDING_ADMIN_APPROVAL",
      title: "Pending Staff Resolution Approval",
      message: `${req.user.name} submitted resolution proof for "${existing.title}" (${existing.category}).`,
      complaintId: existing.id,
    });

    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Resolution proof submitted. Awaiting Admin approval.",
      data: enriched,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};
