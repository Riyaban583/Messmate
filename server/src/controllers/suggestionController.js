import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const mapSuggestionFromSupabase = (s) => ({
  id: s.id,
  userId: s.user_id,
  submittedBy: s.submitted_by,
  title: s.title,
  description: s.description,
  category: s.category,
  dietary: s.dietary,
  status: s.status,
  upvotes: Array.isArray(s.upvotes) ? s.upvotes : [],
  upvoteCount: s.upvote_count || 0,
  adminComment: s.admin_comment || "",
  createdAt: s.created_at,
});

export const getSuggestions = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data, error } = await supabase
    .from("suggestions")
    .select("*")
    .order("upvote_count", { ascending: false });

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  return res.status(200).json({
    success: true,
    data: (data || []).map(mapSuggestionFromSupabase),
  });
};

export const submitSuggestion = async (req, res) => {
  const { title, description, category, dietary } = req.body;
  const userId = req.user ? (req.user.id || req.user._id) : null;
  const submittedBy = req.user?.name || "Student";

  if (!title || !description || !category) {
    return res.status(400).json({ success: false, message: "Title, description, and category are required." });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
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
    id: `sug_${Date.now()}`,
    user_id: validUserId,
    submitted_by: submittedBy,
    title: title.trim(),
    description: description.trim(),
    category,
    dietary: dietary || "Veg",
    status: "Under Review",
    upvotes: userId ? [userId] : [],
    upvote_count: 1,
    admin_comment: "",
    created_at: new Date().toISOString(),
  };

  const { data: created, error } = await supabase
    .from("suggestions")
    .insert([newRecord])
    .select()
    .single();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  return res.status(201).json({
    success: true,
    message: "Food suggestion submitted for community voting!",
    data: mapSuggestionFromSupabase(created),
  });
};

export const voteSuggestion = async (req, res) => {
  const { id } = req.params;
  const userId = req.user ? (req.user.id || req.user._id) : null;

  if (!userId) {
    return res.status(401).json({ success: false, message: "Authentication required to vote." });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: item, error: findErr } = await supabase
    .from("suggestions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (findErr) {
    return res.status(500).json({ success: false, message: findErr.message });
  }

  if (!item) {
    return res.status(404).json({ success: false, message: "Suggestion not found." });
  }

  const upvoteList = Array.isArray(item.upvotes) ? [...item.upvotes] : [];
  const existingIdx = upvoteList.indexOf(userId);
  let hasVoted = false;

  if (existingIdx > -1) {
    upvoteList.splice(existingIdx, 1);
    hasVoted = false;
  } else {
    upvoteList.push(userId);
    hasVoted = true;
  }

  const { data: updated, error: updateErr } = await supabase
    .from("suggestions")
    .update({ upvotes: upvoteList, upvote_count: upvoteList.length })
    .eq("id", id)
    .select()
    .single();

  if (updateErr) {
    return res.status(500).json({ success: false, message: updateErr.message });
  }

  return res.status(200).json({
    success: true,
    message: hasVoted ? "Upvote added!" : "Upvote removed.",
    data: mapSuggestionFromSupabase(updated),
  });
};

export const updateSuggestionStatus = async (req, res) => {
  const { id } = req.params;
  const { status, adminComment } = req.body;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const updatePayload = {};
  if (status) updatePayload.status = status;
  if (adminComment !== undefined) updatePayload.admin_comment = adminComment;

  const { data: updated, error } = await supabase
    .from("suggestions")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: "Suggestion not found." });
  }

  return res.status(200).json({
    success: true,
    message: "Suggestion status updated.",
    data: mapSuggestionFromSupabase(updated),
  });
};

export const deleteSuggestion = async (req, res) => {
  const { id } = req.params;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { error } = await supabase.from("suggestions").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  return res.status(200).json({
    success: true,
    message: "Suggestion deleted.",
  });
};
