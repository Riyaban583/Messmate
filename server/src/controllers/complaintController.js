import { supabase, isSupabaseConfigured } from "../config/supabase.js";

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
});

export const submitComplaint = async (req, res) => {
  try {
    const { category, meal, priority, title, description, isAnonymous } = req.body;
    const userId = req.user.id;
    const studentName = isAnonymous ? "Anonymous Student" : req.user.name;
    const studentEmail = req.user.email;
    const roomNumber = req.user.roomNumber || "";
    const categories = ["Food Quality", "Hygiene", "Quantity", "Staff Behavior", "Timing", "Other"];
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

    const ticketId = `cmp_${Date.now()}`;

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
      is_anonymous: Boolean(isAnonymous),
      created_at: new Date().toISOString(),
    };

    const { data: created, error } = await supabase
      .from("complaints")
      .insert([newRecord])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(201).json({
      success: true,
      message: "Complaint registered successfully. Ticket ID generated.",
      data: mapComplaintFromSupabase(created),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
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

  return res.status(200).json({
    success: true,
    data: (data || []).map(mapComplaintFromSupabase),
  });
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

  const formatted = (data || []).map(mapComplaintFromSupabase);
  return res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted,
  });
};

export const updateComplaintStatus = async (req, res) => {
  const { id } = req.params;
  const { status, adminResponse } = req.body;
  const allowedStatuses = ["Pending", "Under Review", "In Progress", "Resolved"];

  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be Pending, Under Review, In Progress, or Resolved.",
    });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const updatePayload = {};
  if (status) updatePayload.status = status;
  if (adminResponse !== undefined) updatePayload.admin_response = adminResponse;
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

  return res.status(200).json({
    success: true,
    message: "Complaint ticket updated successfully.",
    data: mapComplaintFromSupabase(updated),
  });
};
