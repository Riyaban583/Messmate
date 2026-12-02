import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDERED_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const getAnalyticsSummary = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({
      success: false,
      message: "Supabase database is not configured.",
    });
  }

  try {
    const [
      { data: feedbacks = [], error: fbErr },
      { data: complaints = [], error: cmpErr },
      { data: suggestions = [], error: sugErr },
      { data: users = [], error: usrErr },
    ] = await Promise.all([
      supabase.from("feedbacks").select("user_id, rating, food_name, meal_type, date, created_at"),
      supabase
        .from("complaints")
        .select("id, title, category, priority, status, student_name, is_anonymous, created_at")
        .order("created_at", { ascending: false }),
      supabase.from("suggestions").select("id, status"),
      supabase.from("users").select("id, role"),
    ]);

    if (fbErr || cmpErr || sugErr || usrErr) {
      const errMsg = fbErr?.message || cmpErr?.message || sugErr?.message || usrErr?.message;
      return res.status(500).json({ success: false, message: `Analytics query failed: ${errMsg}` });
    }

    const today = new Date().toISOString().split("T")[0];
    const totalStudents = users.filter((u) => u.role !== "admin").length;
    const totalFeedbackCount = feedbacks.length;
    const todayFeedbacks = feedbacks.filter((f) => {
      const fbDate = f.date || (f.created_at ? f.created_at.split("T")[0] : "");
      return fbDate === today;
    });
    const todayFeedbackCount = todayFeedbacks.length;
    const todayUniqueParticipants = new Set(todayFeedbacks.map((f) => f.user_id).filter(Boolean)).size;

    const averageRating =
      totalFeedbackCount > 0
        ? Number((feedbacks.reduce((acc, f) => acc + Number(f.rating || 0), 0) / totalFeedbackCount).toFixed(2))
        : 0;

    const uniqueReviewers = new Set(feedbacks.map((f) => f.user_id).filter(Boolean)).size;
    const participationPct =
      totalStudents > 0 ? Math.min(100, (uniqueReviewers / totalStudents) * 100) : 0;
    const participationRate = `${participationPct.toFixed(1)}%`;

    const totalComplaints = complaints.length;
    const resolvedComplaints = complaints.filter(
      (c) => c.status === "Resolved" || c.status === "Closed"
    ).length;
    const pendingComplaints = totalComplaints - resolvedComplaints;
    const complaintResolutionRate =
      totalComplaints > 0
        ? `${((resolvedComplaints / totalComplaints) * 100).toFixed(1)}%`
        : "0.0%";

    const activeSuggestions = suggestions.length;

    // Group feedbacks by dish name
    const foodMap = new Map();
    for (const fb of feedbacks) {
      const name = fb.food_name || "Unknown Dish";
      const existing = foodMap.get(name) || {
        name,
        category: fb.meal_type || "General",
        sum: 0,
        totalVotes: 0,
      };
      existing.sum += Number(fb.rating || 0);
      existing.totalVotes += 1;
      foodMap.set(name, existing);
    }

    const foodRatings = Array.from(foodMap.values())
      .map((item) => {
        const avg = Number((item.sum / item.totalVotes).toFixed(2));
        return {
          name: item.name,
          category: item.category,
          rating: avg,
          avgRating: avg,
          totalVotes: item.totalVotes,
        };
      })
      .sort((a, b) => b.avgRating - a.avgRating || b.totalVotes - a.totalVotes);

    const topFoodItems = foodRatings.slice(0, 5);
    const bottomFoodItems = [...foodRatings]
      .sort((a, b) => a.avgRating - b.avgRating || b.totalVotes - a.totalVotes)
      .slice(0, 3);

    // Group feedbacks by day of week
    const dayMap = new Map(ORDERED_DAYS.map((d) => [d, { day: d, sum: 0, feedbackCount: 0 }]));
    for (const fb of feedbacks) {
      const dt = fb.date || fb.created_at;
      if (!dt) continue;
      const dayLabel = WEEK_DAYS[new Date(dt).getDay()];
      const entry = dayMap.get(dayLabel);
      if (entry) {
        entry.sum += Number(fb.rating || 0);
        entry.feedbackCount += 1;
      }
    }
    const weeklyRatingTrend = ORDERED_DAYS.map((d) => {
      const entry = dayMap.get(d);
      return {
        day: d,
        rating: entry.feedbackCount > 0 ? Number((entry.sum / entry.feedbackCount).toFixed(2)) : 0,
        feedbackCount: entry.feedbackCount,
      };
    });

    // Group complaints by category
    const categoryMap = new Map();
    for (const c of complaints) {
      const cat = c.category || "Other";
      const entry = categoryMap.get(cat) || { category: cat, count: 0, resolved: 0 };
      entry.count += 1;
      if (c.status === "Resolved" || c.status === "Closed") {
        entry.resolved += 1;
      }
      categoryMap.set(cat, entry);
    }
    const complaintsByCategory = Array.from(categoryMap.values()).sort((a, b) => b.count - a.count);

    const recentComplaints = complaints.slice(0, 5).map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      priority: c.priority,
      status: c.status,
      studentName: c.is_anonymous ? "Anonymous Student" : c.student_name,
      createdAt: c.created_at,
    }));

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalStudents,
          averageRating,
          totalFeedbackCount,
          todayFeedbackCount,
          todayUniqueParticipants,
          participationRate,
          participationPct: Number(participationPct.toFixed(1)),
          complaintResolutionRate,
          totalComplaints,
          pendingComplaints,
          resolvedComplaints,
          activeSuggestions,
          popularFood: topFoodItems[0]?.name || "No ratings yet",
          leastRatedFood: bottomFoodItems[0]?.name || "No ratings yet",
        },
        foodRatings,
        topFoodItems,
        bottomFoodItems,
        weeklyRatingTrend,
        complaintsByCategory,
        recentComplaints,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
