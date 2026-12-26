import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const mapFeedbackFromSupabase = (f) => ({
  id: f.id,
  userId: f.user_id,
  userName: f.user_name,
  foodName: f.food_name,
  dishName: f.food_name,
  mealType: f.meal_type,
  rating: f.rating,
  comment: f.comment,
  date: f.date,
  createdAt: f.created_at,
});

const mapAnonymousFeedback = (f) => ({
  id: f.id,
  foodName: f.food_name,
  dishName: f.food_name,
  mealType: f.meal_type,
  rating: f.rating,
  comment: f.comment,
  date: f.date,
  createdAt: f.created_at,
});

export const submitFeedback = async (req, res) => {
  try {
    const { foodName, mealType, rating, comment } = req.body;
    const userId = req.user ? (req.user.id || req.user._id) : null;
    const userName = req.user?.name || "Student";
    const today = new Date().toISOString().split("T")[0];

    if (!foodName || !rating) {
      return res.status(400).json({ success: false, message: "Food item and rating are required." });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5 stars." });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    if (userId) {
      const { data: existingFb } = await supabase
        .from("feedbacks")
        .select("id")
        .eq("user_id", userId)
        .eq("food_name", foodName)
        .eq("date", today)
        .maybeSingle();

      if (existingFb) {
        return res.status(409).json({
          success: false,
          message: "You have already submitted feedback for this food item today.",
        });
      }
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

    const feedbackRecord = {
      id: `fb_${Date.now()}`,
      user_id: validUserId,
      user_name: userName,
      food_name: foodName,
      meal_type: mealType || "General",
      rating: Number(rating),
      comment: comment ? comment.trim().slice(0, 300) : "",
      date: today,
      created_at: new Date().toISOString(),
    };

    const { data: created, error } = await supabase
      .from("feedbacks")
      .insert([feedbackRecord])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully!",
      data: mapFeedbackFromSupabase(created),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getMyFeedback = async (req, res) => {
  const userId = req.user ? (req.user.id || req.user._id) : null;

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  let query = supabase.from("feedbacks").select("*").order("created_at", { ascending: false });
  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  return res.status(200).json({
    success: true,
    data: (data || []).map(mapFeedbackFromSupabase),
  });
};

export const getAdminFeedback = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data, error } = await supabase
    .from("feedbacks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  const formatted = (data || []).map(mapAnonymousFeedback);
  return res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted,
  });
};
