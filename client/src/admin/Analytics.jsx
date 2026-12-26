import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { analyticsApi, feedbackApi } from "../services/api";
import { Star, Sparkles, AlertTriangle, TrendingUp, Download, AlertCircle, MessageSquare, CheckCircle2, Lightbulb, Search, User, Clock } from "lucide-react";
import KpiCard from "../components/KpiCard";
import { KpiGridSkeleton, CardSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../context/ToastContext";
import { formatDate } from "../utils/formatDate";

export default function Analytics() {
  const toast = useToast();
  const [analyticsData, setAnalyticsData] = useState(null);
  const [feedbackReviews, setFeedbackReviews] = useState([]);
  const [reviewSearch, setReviewSearch] = useState("");
  const [mealFilter, setMealFilter] = useState("All");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [summaryRes, fbRes] = await Promise.allSettled([
          analyticsApi.summary(),
          feedbackApi.adminList(),
        ]);
        if (summaryRes.status === "fulfilled" && summaryRes.value?.data) {
          setAnalyticsData(summaryRes.value.data);
        } else {
          setError("Unable to load analytics data.");
        }
        if (fbRes.status === "fulfilled" && Array.isArray(fbRes.value?.data)) {
          setFeedbackReviews(fbRes.value.data);
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch analytics from server.");
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const overview = analyticsData?.overview || {};
  const foodRatings = analyticsData?.foodRatings || [];
  const topRated = analyticsData?.topFoodItems || [];
  const lowestRated = analyticsData?.bottomFoodItems || [];
  const complaintsByCategory = analyticsData?.complaintsByCategory || [];
  const weeklyRatingTrend = analyticsData?.weeklyRatingTrend || [];

  const handleExportCSV = () => {
    if (foodRatings.length === 0) {
      toast.warning("No dish ratings available to export yet.");
      return;
    }

    const csvRows = ["Item Name,Category,Average Rating,Total Votes"];
    foodRatings.forEach((item) => {
      csvRows.push(`"${item.name}","${item.category || "General"}",${item.avgRating},${item.totalVotes || 0}`);
    });

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `MessMate_Analytics_Report_${new Date().toISOString().split("T")[0]}.csv`);
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success("Analytics CSV report exported successfully!");
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
            <Sparkles size={14} className="text-amber-600" />
            <span>Executive Analytics & Quality Intelligence</span>
          </div>
          <h1 className="text-h1 pt-1">Mess Quality & Feedback Analytics</h1>
          <p className="text-body-sm">
            Live student satisfaction metrics, dish performance leaderboards, and complaint distributions.
          </p>
        </div>

        <button onClick={handleExportCSV} className="btn-primary shadow-md flex items-center gap-2 self-start md:self-auto">
          <Download size={16} />
          <span>Export CSV Report</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <KpiGridSkeleton count={4} />
          <div className="grid md:grid-cols-2 gap-6">
            <CardSkeleton rows={3} />
            <CardSkeleton rows={3} />
          </div>
        </div>
      ) : error ? (
        <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Average Rating"
              value={overview.averageRating > 0 ? `${overview.averageRating} ★` : "—"}
              subtitle="Live student score"
              icon={Star}
              accent="amber"
            />
            <KpiCard
              label="Total Feedbacks"
              value={overview.totalFeedbackCount ?? 0}
              subtitle={`${overview.participationRate || "0.0%"} participation`}
              icon={MessageSquare}
              accent="primary"
            />
            <KpiCard
              label="Resolution Rate"
              value={overview.complaintResolutionRate || "0.0%"}
              subtitle={`${overview.resolvedComplaints ?? 0} of ${overview.totalComplaints ?? 0} resolved`}
              icon={CheckCircle2}
              accent="secondary"
            />
            <KpiCard
              label="Active Suggestions"
              value={overview.activeSuggestions ?? 0}
              subtitle="Community dish ideas"
              icon={Lightbulb}
              accent="rose"
            />
          </div>

          {/* Leaderboard Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Top Rated */}
            <div className="card border-emerald-200/90 bg-emerald-50/30 space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-2.5">
                <h3 className="text-base font-bold text-emerald-900 font-display flex items-center gap-2">
                  <TrendingUp size={18} className="text-emerald-600" />
                  Highest Rated Dishes
                </h3>
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Student Favorites
                </span>
              </div>
              {topRated.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No dish ratings submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {topRated.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200/70 shadow-2xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-extrabold">
                          #{idx + 1}
                        </span>
                        <div>
                          <span className="font-bold text-sm text-ink-primary">{item.name}</span>
                          <p className="text-[10px] text-ink-muted">{item.totalVotes} review{item.totalVotes === 1 ? "" : "s"}</p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                        <Star size={12} className="fill-amber-400 text-amber-500" />
                        {Number(item.rating || item.avgRating || 0).toFixed(1)} / 5.0
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Needs Improvement */}
            <div className="card border-rose-200/90 bg-rose-50/30 space-y-3">
              <div className="flex items-center justify-between border-b border-rose-200 pb-2.5">
                <h3 className="text-base font-bold text-rose-900 font-display flex items-center gap-2">
                  <AlertTriangle size={18} className="text-rose-600" />
                  Dishes Needing Recipe Review
                </h3>
                <span className="text-xs font-extrabold text-rose-700 bg-rose-100/80 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Action Priority
                </span>
              </div>
              {lowestRated.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No dish ratings submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {lowestRated.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between p-3 rounded-xl bg-white border border-rose-200/70 shadow-2xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center text-xs font-extrabold">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-sm text-ink-primary">{item.name}</p>
                          <p className="text-[10px] text-ink-muted">{item.totalVotes} review{item.totalVotes === 1 ? "" : "s"}</p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 flex items-center gap-1">
                        <Star size={12} className="fill-rose-400 text-rose-500" />
                        {Number(item.rating || item.avgRating || 0).toFixed(1)} / 5.0
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* BarChart: Average Rating by Food */}
          <div className="card space-y-4 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-display text-ink-primary">Overall Dish Ratings Overview</h3>
              <span className="text-xs text-ink-muted">Scale 1.0 to 5.0</span>
            </div>
            {foodRatings.length === 0 ? (
              <p className="text-xs text-ink-muted py-12 text-center">
                No dish rating data available yet. Ratings submitted by students will appear here.
              </p>
            ) : (
              <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={foodRatings} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5C5A54" }} interval={0} angle={-15} textAnchor="end" />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1C1B19", borderRadius: "12px", border: "none", color: "#fff" }}
                      itemStyle={{ color: "#F8F7F4" }}
                    />
                    <Bar dataKey="avgRating" radius={[6, 6, 0, 0]}>
                      {foodRatings.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.avgRating >= 4.2 ? "#0D7A5F" : entry.avgRating >= 3.5 ? "#D85A30" : "#B91C1C"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Weekly Rating Trend & Complaints by Category */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card space-y-4 bg-white">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold font-display text-ink-primary">Weekly Rating Trend</h3>
                <span className="text-xs text-ink-muted">Mon – Sun</span>
              </div>
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={weeklyRatingTrend} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#5C5A54" }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1C1B19", borderRadius: "12px", border: "none", color: "#fff" }}
                    />
                    <Bar dataKey="rating" fill="#D85A30" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card space-y-4 bg-white">
              <h3 className="text-base font-bold font-display text-ink-primary">Complaints Distribution by Category</h3>
              {complaintsByCategory.length === 0 ? (
                <p className="text-xs text-ink-muted py-12 text-center">No complaints recorded yet.</p>
              ) : (
                <div style={{ width: "100%", height: 240 }}>
                  <ResponsiveContainer>
                    <BarChart data={complaintsByCategory} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                      <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#1C1B19", borderRadius: "12px", border: "none", color: "#fff" }}
                      />
                      <Bar dataKey="count" fill="#0D7A5F" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Student Feedback & Written Reviews */}
          <div className="card space-y-4 bg-white">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/70 pb-3">
              <div>
                <h3 className="text-base font-bold font-display text-ink-primary flex items-center gap-2">
                  <MessageSquare size={17} className="text-primary" />
                  <span>Student Feedback &amp; Written Reviews</span>
                </h3>
                <p className="text-xs text-ink-muted">
                  All dish ratings and written feedback submitted by hostel students ({feedbackReviews.length} total)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder="Search dish, student, or review..."
                    className="input-field pl-8 py-1.5 text-xs w-52"
                  />
                </div>

                <select
                  aria-label="Filter reviews by meal"
                  value={mealFilter}
                  onChange={(e) => setMealFilter(e.target.value)}
                  className="input-field py-1.5 text-xs w-32"
                >
                  <option value="All">All Meals</option>
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>

                <select
                  aria-label="Filter reviews by rating"
                  value={ratingFilter}
                  onChange={(e) => setRatingFilter(e.target.value)}
                  className="input-field py-1.5 text-xs w-36"
                >
                  <option value="All">All Ratings</option>
                  <option value="low">Low (1–2 ★)</option>
                  <option value="mid">Average (3 ★)</option>
                  <option value="high">Positive (4–5 ★)</option>
                </select>
              </div>
            </div>

            {(() => {
              const filteredReviews = feedbackReviews.filter((fb) => {
                if (mealFilter !== "All" && (fb.mealType || "").toLowerCase() !== mealFilter) {
                  return false;
                }
                const score = Number(fb.rating || 0);
                if (ratingFilter === "low" && score > 2) return false;
                if (ratingFilter === "mid" && score !== 3) return false;
                if (ratingFilter === "high" && score < 4) return false;
                const q = reviewSearch.trim().toLowerCase();
                if (q) {
                  const hay = `${fb.foodName || ""} ${fb.userName || ""} ${fb.comment || ""} ${fb.mealType || ""}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });

              if (filteredReviews.length === 0) {
                return (
                  <p className="text-xs text-ink-muted py-10 text-center">
                    No student feedback reviews match the current filter.
                  </p>
                );
              }

              return (
                <div className="grid md:grid-cols-2 gap-3">
                  {filteredReviews.map((fb) => {
                    const score = Number(fb.rating || 0);
                    const badgeTone =
                      score >= 4
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : score >= 3
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200";
                    return (
                      <div
                        key={fb.id}
                        className="p-3.5 rounded-xl border border-border/70 bg-surface-page/50 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-ink-primary truncate">
                              {fb.foodName || "Dish Feedback"}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted mt-0.5">
                              <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                                <User size={11} />
                                {fb.userName || "Student"}
                              </span>
                              <span className="capitalize px-2 py-0.5 rounded-md bg-white border border-border/70 font-semibold">
                                {fb.mealType || "General"}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} />
                                {formatDate(fb.createdAt || fb.date)}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 ${badgeTone}`}
                          >
                            <Star size={12} className="fill-current" />
                            {score}/5
                          </span>
                        </div>

                        {fb.comment ? (
                          <p className="text-xs text-ink-primary bg-white px-3 py-2 rounded-lg border border-border/60 leading-relaxed">
                            &ldquo;{fb.comment}&rdquo;
                          </p>
                        ) : (
                          <p className="text-[11px] text-ink-muted italic">Rating only (no written comment)</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
}
