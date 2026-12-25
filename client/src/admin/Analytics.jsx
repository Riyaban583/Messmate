import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { analyticsApi } from "../services/api";
import { Star, Sparkles, AlertTriangle, TrendingUp, Download, AlertCircle, MessageSquare, CheckCircle2, Lightbulb } from "lucide-react";
import KpiCard from "../components/KpiCard";
import { KpiGridSkeleton, CardSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../context/ToastContext";

export default function Analytics() {
  const toast = useToast();
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await analyticsApi.summary();
        if (res?.data) {
          setAnalyticsData(res.data);
        } else {
          setError("Unable to load anlaysis and analytics data.");
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch anlaysis and  analytics from server.");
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
        </>
      )}
    </div>
  );
}
