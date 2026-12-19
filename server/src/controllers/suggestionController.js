import { randomUUID } from "crypto";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { removeEvidence, uploadEvidence, withSignedEvidence } from "../services/evidenceStorage.js";

const mapSuggestionFromSupabase = (s, userVoted = false) => ({
  id: s.id,
  userId: s.user_id,
  submittedBy: s.submitted_by,
  title: s.title,
  description: s.description,
  category: s.category,
  dietary: s.dietary,
  status: s.status,
  upvoteCount: Number(s.upvote_count || 0),
  userVoted,
  adminComment: s.admin_comment || "",
  createdAt: s.created_at,
  evidence: s.evidence || [],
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

  const { data: userVotes, error: votesError } = await supabase
    .from("suggestion_votes")
    .select("suggestion_id")
    .eq("user_id", req.user.id);

  if (votesError) {
    return res.status(500).json({ success: false, message: votesError.message });
  }

  const votedSuggestionIds = new Set((userVotes || []).map((vote) => vote.suggestion_id));

  try {
    const suggestions = await Promise.all((data || []).map((suggestion) =>
      withSignedEvidence(mapSuggestionFromSupabase(suggestion, votedSuggestionIds.has(suggestion.id)))
    ));
    return res.status(200).json({ success: true, data: suggestions });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const submitSuggestion = async (req, res) => {
  const { title, description, category, dietary } = req.body;
  const userId = req.user.id;
  const submittedBy = req.user.name;
  const categories = ["Breakfast", "Lunch", "Snacks", "Dinner", "Special Meal"];
  const dietaryOptions = ["Veg", "Non-Veg", "Jain", "Special"];

  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.trim().length > 100 ||
    typeof description !== "string" ||
    !description.trim() ||
    description.trim().length > 500 ||
    !categories.includes(category) ||
    !dietaryOptions.includes(dietary || "Veg")
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid title, description, category, and dietary preference.",
    });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const suggestionId = `sug_${randomUUID()}`;
  let evidence;
  let signedEvidence;
  try {
    evidence = await uploadEvidence(req.files || [], "suggestions", suggestionId);
    signedEvidence = (await withSignedEvidence({ evidence })).evidence;
  } catch (error) {
    if (evidence) {
      try {
        await removeEvidence(evidence);
      } catch (cleanupError) {
        console.error("[Suggestion evidence cleanup failed]", cleanupError);
      }
    }
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }

  const newRecord = {
    id: suggestionId,
    user_id: userId,
    submitted_by: submittedBy,
    title: title.trim(),
    description: description.trim(),
    category,
    dietary: dietary || "Veg",
    status: "Under Review",
    upvotes: [],
    upvote_count: 0,
    admin_comment: "",
    evidence,
    created_at: new Date().toISOString(),
  };

  const { data: created, error } = await supabase
    .from("suggestions")
    .insert([newRecord])
    .select()
    .single();

  if (error) {
    try {
      await removeEvidence(evidence);
    } catch (cleanupError) {
      console.error("[Suggestion evidence cleanup failed]", cleanupError);
    }
    return res.status(500).json({ success: false, message: error.message });
  }

  try {
    return res.status(201).json({
      success: true,
      message: "Food suggestion submitted for community voting!",
      data: { ...mapSuggestionFromSupabase(created), evidence: signedEvidence },
    });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const voteSuggestion = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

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

  const { error: insertErr } = await supabase
    .from("suggestion_votes")
    .insert({ suggestion_id: id, user_id: userId });

  if (insertErr?.code === "23505") {
    return res.status(409).json({ success: false, message: "You have already upvoted this suggestion." });
  }

  if (insertErr) {
    return res.status(500).json({ success: false, message: insertErr.message });
  }

  const { data: updated, error: updateErr } = await supabase
    .from("suggestions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (updateErr) {
    return res.status(500).json({ success: false, message: updateErr.message });
  }

  return res.status(200).json({
    success: true,
    message: "Upvote recorded.",
    data: mapSuggestionFromSupabase(updated, true),
  });
};

export const updateSuggestionStatus = async (req, res) => {
  const { id } = req.params;
  const { status, adminComment } = req.body;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const allowedStatuses = ["Under Review", "Approved", "Rejected", "Implemented"];
  if (status !== undefined && !allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be Under Review, Approved, Rejected, or Implemented.",
    });
  }

  if (adminComment !== undefined && typeof adminComment !== "string") {
    return res.status(400).json({ success: false, message: "Admin comment must be text." });
  }

  const updatePayload = {};
  if (status) updatePayload.status = status;
  if (adminComment !== undefined) updatePayload.admin_comment = adminComment;
  if (typeof adminComment === "string" && adminComment.length > 500) {
    return res.status(400).json({ success: false, message: "Admin comment must be 500 characters or fewer." });
  }

  if (Object.keys(updatePayload).length === 0) {
    return res.status(400).json({ success: false, message: "Provide a status or admin comment to update." });
  }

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

  try {
    return res.status(200).json({
      success: true,
      message: "Suggestion status updated.",
      data: await withSignedEvidence(mapSuggestionFromSupabase(updated)),
    });
  } catch (error) {
    return res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
};

export const deleteSuggestion = async (req, res) => {
  const { id } = req.params;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: suggestion, error: findError } = await supabase
    .from("suggestions")
    .select("evidence")
    .eq("id", id)
    .maybeSingle();

  if (findError) {
    return res.status(500).json({ success: false, message: findError.message });
  }
  if (!suggestion) {
    return res.status(404).json({ success: false, message: "Suggestion not found." });
  }

  try {
    await removeEvidence(suggestion.evidence || []);
  } catch (error) {
    return res.status(502).json({ success: false, message: error.message });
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
