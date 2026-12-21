import { randomUUID } from "crypto";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { removeEvidence, uploadEvidence, withSignedEvidence } from "../services/evidenceStorage.js";
import { validateAdminComplaintUpdate } from "../utils/complaintValidation.js";

const mapComplaintFromSupabase = (c) => ({
  id: c.id,
  userId: c.user_id,
  studentName: c.student_name,
  studentEmail: c.student_email,
  roomNumber: c.room_number,
  category: c.category,
  meal: c.meal,
  priority: c.priority,
  status: !c.status || c.status === "Submitted"
    ? "Pending"
    : c.status === "Review"
      ? "Under Review"
      : c.status,
  title: c.title,
  description: c.description,
  adminResponse: c.admin_response,
  isAnonymous: c.is_anonymous,
  createdAt: c.created_at,
  resolvedAt: c.resolved_at,
  evidence: c.evidence || [],
});

export const submitComplaint = async (req, res) => {
  try {
    const { category, meal, priority, title, description } = req.body;
    const isAnonymous = req.body.isAnonymous === true || req.body.isAnonymous === "true";
    const userId = req.user.id;
    const studentName = isAnonymous ? "Anonymous Student" : req.user.name;
    const studentEmail = req.user.email;
    const roomNumber = req.user.roomNumber || "";
    const categories = ["Food Quality", "Hygiene", "Taste", "Quantity", "Infrastructure", "Staff Behavior", "Timing", "Other"];
    const meals = ["Breakfast", "Lunch", "Snacks", "Dinner", "General"];
    const priorities = ["Low", "Medium", "High", "Urgent"];

    if (!categories.includes(category) || !meals.includes(meal || "General") || !priorities.includes(priority || "Medium")) {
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
    let signedEvidence;
    try {
      signedEvidence = (await withSignedEvidence({ evidence })).evidence;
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

    return res.status(201).json({
      success: true,
      message: "Complaint registered successfully. Ticket ID generated.",
      data: { ...mapComplaintFromSupabase(created), evidence: signedEvidence },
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
    const complaints = await Promise.all(
      (data || []).map((complaint) => withSignedEvidence(mapComplaintFromSupabase(complaint)))
    );
    return res.status(200).json({ success: true, data: complaints });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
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

  let formatted;
  try {
    formatted = await Promise.all(
      (data || []).map((complaint) => withSignedEvidence(mapComplaintFromSupabase(complaint)))
    );
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
  return res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted,
  });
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
  if (status) updatePayload.resolved_at = status === "Resolved" ? new Date().toISOString() : null;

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
    return res.status(200).json({
      success: true,
      message: "Complaint ticket updated successfully.",
      data: await withSignedEvidence(mapComplaintFromSupabase(updated)),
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
    .select("evidence")
    .eq("id", id)
    .maybeSingle();

  if (findError) {
    return res.status(500).json({ success: false, message: findError.message });
  }
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint ticket not found." });
  }

  try {
    await removeEvidence(complaint.evidence || []);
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
