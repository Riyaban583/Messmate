import { randomUUID } from "crypto";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import {
  removeEvidence,
  uploadEvidence,
  withSignedComplaintMedia,
} from "../services/evidenceStorage.js";
import {
  COMPLAINT_CATEGORIES,
  validateAdminComplaintUpdate,
  validateRejectionPayload,
} from "../utils/complaintValidation.js";
import { notifyUser, notifyUsersByRole } from "../services/notificationService.js";
import { isMissingSchemaError, migrationRequiredMessage } from "../utils/supabaseHelpers.js";

export const normalizeComplaintStatus = (status) => {
  if (!status || status === "Submitted") return "Pending";
  if (status === "Review") return "Under Review";
  return status;
};

export const mapComplaintFromSupabase = (c, userLookup = new Map()) => {
  const assignedUser = c.assigned_staff_id ? userLookup.get(c.assigned_staff_id) || null : null;
  const approvedUser = c.approved_by ? userLookup.get(c.approved_by) || null : null;

  return {
    id: c.id,
    userId: c.user_id,
    studentName: c.student_name,
    studentEmail: c.student_email,
    roomNumber: c.room_number || "",
    category: c.category,
    meal: c.meal,
    priority: c.priority,
    status: normalizeComplaintStatus(c.status),
    title: c.title,
    description: c.description,
    adminResponse: c.admin_response || "",
    isAnonymous: Boolean(c.is_anonymous),
    createdAt: c.created_at,
    resolvedAt: c.resolved_at || null,
    evidence: Array.isArray(c.evidence) ? c.evidence : [],
    assignedStaffId: c.assigned_staff_id || null,
    assignedStaff: assignedUser
      ? {
          id: assignedUser.id,
          name: assignedUser.name,
          email: assignedUser.email,
          staffRole: assignedUser.staff_role || "Mess Worker",
        }
      : null,
    acceptedAt: c.accepted_at || null,
    progressUpdates: Array.isArray(c.progress_updates) ? c.progress_updates : [],
    resolutionDescription: c.resolution_description || "",
    resolutionMedia: Array.isArray(c.resolution_media) ? c.resolution_media : [],
    resolutionSubmittedAt: c.resolution_submitted_at || null,
    approvedById: c.approved_by || null,
    approvedBy: approvedUser
      ? { id: approvedUser.id, name: approvedUser.name }
      : null,
    approvedAt: c.approved_at || null,
    rejectionReason: c.rejection_reason || "",
  };
};

export const fetchComplaintUserLookup = async (rows = []) => {
  const lookup = new Map();
  if (!isSupabaseConfigured() || !supabase || !rows.length) return lookup;

  const ids = Array.from(
    new Set(
      rows
        .flatMap((r) => [r.assigned_staff_id, r.approved_by])
        .filter(Boolean)
    )
  );
  if (!ids.length) return lookup;

  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, staff_role")
    .in("id", ids);

  if (!error && Array.isArray(data)) {
    for (const u of data) {
      lookup.set(u.id, u);
    }
  }
  return lookup;
};

export const enrichAndSignComplaints = async (rows = []) => {
  const userLookup = await fetchComplaintUserLookup(rows);
  return Promise.all(
    rows.map((row) => withSignedComplaintMedia(mapComplaintFromSupabase(row, userLookup)))
  );
};

export const submitComplaint = async (req, res) => {
  try {
    const { category, meal, priority, title, description } = req.body;
    const isAnonymous = req.body.isAnonymous === true || req.body.isAnonymous === "true";
    const userId = req.user.id;
    const studentName = isAnonymous ? "Anonymous Student" : req.user.name;
    const studentEmail = req.user.email;
    const roomNumber = req.user.roomNumber || "";
    const meals = ["Breakfast", "Lunch", "Snacks", "Dinner", "General"];
    const priorities = ["Low", "Medium", "High", "Urgent"];

    if (!COMPLAINT_CATEGORIES.includes(category) || !meals.includes(meal || "General") || !priorities.includes(priority || "Medium")) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid category, meal, and priority.",
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a title and description within the allowed length limits.",
      });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const ticketId = `cmp_${randomUUID()}`;
    const evidence = await uploadEvidence(req.files || [], "complaints", ticketId);
    let signedPayload;
    try {
      signedPayload = await withSignedComplaintMedia({ evidence, resolutionMedia: [] });
    } catch (error) {
      try {
        await removeEvidence(evidence);
      } catch (cleanupError) {
        console.error("[Complaint evidence cleanup failed]", cleanupError);
      }
      throw error;
    }

    let validUserId = null;
    if (userId) {
      const { data: userRow } = await supabase
        .from("users")
        .select("id")
        .eq("id", userId)
        .maybeSingle();
      if (userRow) validUserId = userRow.id;
    }

    const newRecord = {
      id: ticketId,
      user_id: validUserId,
      student_name: studentName,
      student_email: studentEmail,
      room_number: roomNumber,
      category,
      meal: meal || "General",
      priority: priority || "Medium",
      status: "Pending",
      title: title.trim(),
      description: description.trim(),
      admin_response: "",
      evidence,
      is_anonymous: Boolean(isAnonymous),
      created_at: new Date().toISOString(),
    };

    const { data: created, error } = await supabase
      .from("complaints")
      .insert([newRecord])
      .select()
      .single();

    if (error) {
      try {
        await removeEvidence(evidence);
      } catch (cleanupError) {
        console.error("[Complaint evidence cleanup failed]", cleanupError);
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    // Notify mess staff & admins asynchronously (non-blocking)
    await notifyUsersByRole("staff", {
      type: "NEW_COMPLAINT",
      title: `New ${priority || "Medium"} Complaint: ${category}`,
      message: `${title.trim()} (Submitted by ${studentName}${roomNumber ? `, Room ${roomNumber}` : ""})`,
      complaintId: created.id,
    });

    return res.status(201).json({
      success: true,
      message: "Complaint registered successfully. Ticket ID generated.",
      data: {
        ...mapComplaintFromSupabase(created),
        evidence: signedPayload.evidence,
        resolutionMedia: [],
      },
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
};

export const getMyComplaints = async (req, res) => {
  const userId = req.user ? (req.user.id || req.user._id) : null;
  const userEmail = req.user?.email;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  let query = supabase.from("complaints").select("*").order("created_at", { ascending: false });

  if (userId && userEmail) {
    query = query.or(`user_id.eq.${userId},student_email.eq.${userEmail}`);
  } else if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  try {
    const complaints = await enrichAndSignComplaints(data || []);
    return res.status(200).json({ success: true, data: complaints });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const getStudentComplaintById = async (req, res) => {
  const { id } = req.params;
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: complaint, error } = await supabase
    .from("complaints")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint ticket not found." });
  }

  const isOwner =
    (complaint.user_id && complaint.user_id === req.user.id) ||
    (complaint.student_email && complaint.student_email === req.user.email);

  if (!isOwner) {
    return res.status(403).json({ success: false, message: "You do not have access to this complaint." });
  }

  try {
    const [enriched] = await enrichAndSignComplaints([complaint]);
    return res.status(200).json({ success: true, data: enriched });
  } catch (err) {
    return res.status(err.statusCode || 502).json({ success: false, message: err.message });
  }
};

export const getAdminComplaints = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  try {
    const formatted = await enrichAndSignComplaints(data || []);
    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const getPendingApprovals = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .eq("status", "RESOLVED_PENDING_APPROVAL")
    .order("resolution_submitted_at", { ascending: true });

  if (error) {
    if (isMissingSchemaError(error)) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        migrationPending: true,
        message: migrationRequiredMessage,
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }

  try {
    const formatted = await enrichAndSignComplaints(data || []);
    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (err) {
    return res.status(err.statusCode || 502).json({ success: false, message: err.message });
  }
};

export const assignComplaintToStaff = async (req, res) => {
  const { id } = req.params;
  const { staffId } = req.body;

  if (!staffId || typeof staffId !== "string") {
    return res.status(400).json({ success: false, message: "Valid staffId is required." });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: staffUser, error: staffError } = await supabase
    .from("users")
    .select("id, name, email, role, staff_role, is_active")
    .eq("id", staffId)
    .eq("role", "staff")
    .maybeSingle();

  if (staffError) {
    if (isMissingSchemaError(staffError)) {
      return res.status(503).json({ success: false, message: migrationRequiredMessage });
    }
    return res.status(500).json({ success: false, message: staffError.message });
  }

  if (!staffUser) {
    return res.status(404).json({ success: false, message: "Staff member not found." });
  }

  if (staffUser.is_active === false) {
    return res.status(400).json({ success: false, message: "Cannot assign complaint to a deactivated staff member." });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("complaints")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return res.status(500).json({ success: false, message: fetchError.message });
  }
  if (!existing) {
    return res.status(404).json({ success: false, message: "Complaint ticket not found." });
  }

  const now = new Date().toISOString();
  const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];
  const nextStatus = existing.status === "Pending" ? "Accepted" : existing.status;

  const { data: updated, error: updateError } = await supabase
    .from("complaints")
    .update({
      assigned_staff_id: staffUser.id,
      status: nextStatus,
      accepted_at: existing.accepted_at || now,
      progress_updates: [
        ...prevUpdates,
        {
          status: nextStatus,
          note: `Assigned to ${staffUser.name} (${staffUser.staff_role || "Mess Staff"}) by Admin.`,
          updatedBy: req.user.id,
          updatedByName: req.user.name,
          updatedByRole: "Admin",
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

  await notifyUser({
    recipientId: staffUser.id,
    recipientRole: "staff",
    type: "COMPLAINT_ASSIGNED",
    title: "Complaint Assigned to You",
    message: `"${existing.title}" (${existing.category}) has been assigned to you by Admin.`,
    complaintId: existing.id,
  });

  if (existing.user_id) {
    await notifyUser({
      recipientId: existing.user_id,
      recipientRole: "student",
      type: "COMPLAINT_ASSIGNED",
      title: "Complaint Assigned to Staff",
      message: `Your complaint "${existing.title}" has been assigned to ${staffUser.name}.`,
      complaintId: existing.id,
    });
  }

  try {
    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: `Assigned to ${staffUser.name}.`,
      data: enriched,
    });
  } catch (err) {
    return res.status(err.statusCode || 502).json({ success: false, message: err.message });
  }
};

export const approveComplaintResolution = async (req, res) => {
  const { id } = req.params;
  const { adminResponse = "" } = req.body || {};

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

  if (existing.status !== "RESOLVED_PENDING_APPROVAL") {
    return res.status(400).json({
      success: false,
      message: "Only complaints awaiting admin approval can be approved.",
    });
  }

  const now = new Date().toISOString();
  const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];
  const trimmedResponse = typeof adminResponse === "string" ? adminResponse.trim() : "";

  const { data: updated, error } = await supabase
    .from("complaints")
    .update({
      status: "Resolved",
      approved_by: req.user.id,
      approved_at: now,
      resolved_at: now,
      rejection_reason: "",
      admin_response: trimmedResponse || existing.admin_response || "Resolution verified and approved by Admin.",
      progress_updates: [
        ...prevUpdates,
        {
          status: "Resolved",
          note: trimmedResponse || "Resolution verified and approved by Admin.",
          updatedBy: req.user.id,
          updatedByName: req.user.name,
          updatedByRole: "Admin",
          updatedAt: now,
        },
      ],
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (isMissingSchemaError(error)) {
      return res.status(503).json({ success: false, message: migrationRequiredMessage });
    }
    return res.status(500).json({ success: false, message: error.message });
  }

  if (existing.user_id) {
    await notifyUser({
      recipientId: existing.user_id,
      recipientRole: "student",
      type: "RESOLUTION_APPROVED",
      title: "Complaint Resolution Approved",
      message: `Your complaint "${existing.title}" has been verified and officially closed.`,
      complaintId: existing.id,
    });
  }

  if (existing.assigned_staff_id) {
    await notifyUser({
      recipientId: existing.assigned_staff_id,
      recipientRole: "staff",
      type: "RESOLUTION_APPROVED",
      title: "Resolution Approved by Admin",
      message: `Your resolution for "${existing.title}" was approved by Admin.`,
      complaintId: existing.id,
    });
  }

  try {
    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Resolution approved and complaint marked as Resolved.",
      data: enriched,
    });
  } catch (err) {
    return res.status(err.statusCode || 502).json({ success: false, message: err.message });
  }
};

export const rejectComplaintResolution = async (req, res) => {
  const { id } = req.params;
  const { rejectionReason } = req.body || {};

  const validationError = validateRejectionPayload({ rejectionReason });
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

  if (existing.status !== "RESOLVED_PENDING_APPROVAL") {
    return res.status(400).json({
      success: false,
      message: "Only complaints awaiting admin approval can be rejected.",
    });
  }

  const now = new Date().toISOString();
  const reason = rejectionReason.trim();
  const prevUpdates = Array.isArray(existing.progress_updates) ? existing.progress_updates : [];

  const { data: updated, error } = await supabase
    .from("complaints")
    .update({
      status: "Reopened",
      rejection_reason: reason,
      admin_response: reason,
      resolved_at: null,
      progress_updates: [
        ...prevUpdates,
        {
          status: "Reopened",
          note: `Resolution rejected by Admin: ${reason}`,
          updatedBy: req.user.id,
          updatedByName: req.user.name,
          updatedByRole: "Admin",
          updatedAt: now,
        },
      ],
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (isMissingSchemaError(error)) {
      return res.status(503).json({ success: false, message: migrationRequiredMessage });
    }
    return res.status(500).json({ success: false, message: error.message });
  }

  if (existing.assigned_staff_id) {
    await notifyUser({
      recipientId: existing.assigned_staff_id,
      recipientRole: "staff",
      type: "RESOLUTION_REJECTED",
      title: "Resolution Rejected – Reopened",
      message: `Admin reopened "${existing.title}": ${reason}`,
      complaintId: existing.id,
    });
  }

  if (existing.user_id) {
    await notifyUser({
      recipientId: existing.user_id,
      recipientRole: "student",
      type: "RESOLUTION_REJECTED",
      title: "Complaint Reopened for Follow-up",
      message: `Admin requested further work on "${existing.title}".`,
      complaintId: existing.id,
    });
  }

  try {
    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Resolution rejected. Complaint reopened and returned to staff.",
      data: enriched,
    });
  } catch (err) {
    return res.status(err.statusCode || 502).json({ success: false, message: err.message });
  }
};

export const updateComplaintStatus = async (req, res) => {
  const { id } = req.params;
  const { status, adminResponse } = req.body;
  const validationError = validateAdminComplaintUpdate({ status, adminResponse });
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const updatePayload = {};
  if (status) updatePayload.status = status;
  if (adminResponse !== undefined) updatePayload.admin_response = adminResponse.trim();
  if (status) {
    updatePayload.resolved_at = status === "Resolved" ? new Date().toISOString() : null;
  }

  const { data: updated, error } = await supabase
    .from("complaints")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: "Complaint ticket not found." });
  }

  try {
    const [enriched] = await enrichAndSignComplaints([updated]);
    return res.status(200).json({
      success: true,
      message: "Complaint ticket updated successfully.",
      data: enriched,
    });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const deleteComplaint = async (req, res) => {
  const { id } = req.params;
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: complaint, error: findError } = await supabase
    .from("complaints")
    .select("evidence, resolution_media")
    .eq("id", id)
    .maybeSingle();

  if (findError) {
    return res.status(500).json({ success: false, message: findError.message });
  }
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint ticket not found." });
  }

  try {
    const allMedia = [
      ...(Array.isArray(complaint.evidence) ? complaint.evidence : []),
      ...(Array.isArray(complaint.resolution_media) ? complaint.resolution_media : []),
    ];
    await removeEvidence(allMedia);
  } catch (error) {
    return res.status(502).json({ success: false, message: error.message });
  }

  const { error } = await supabase.from("complaints").delete().eq("id", id);
  if (error) {
    console.error(`[Complaint deletion failed after evidence cleanup] ${id}`, error);
    return res.status(500).json({
      success: false,
      message: "Evidence was removed, but the complaint could not be deleted. Contact an administrator.",
    });
  }

  return res.status(200).json({ success: true, message: "Complaint and attached evidence deleted." });
};
