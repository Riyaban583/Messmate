import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  MessageSquare,
  MessageSquareWarning,
  Star,
  ClipboardList,
  ClipboardCheck,
  ShieldCheck,
  ArrowRight,
  CalendarDays,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Activity,
  HardHat,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import KpiCard from "../components/KpiCard";
import StatusBadge from "../components/StatusBadge";
import { KpiGridSkeleton, CardSkeleton } from "../components/LoadingSkeleton";
import { analyticsApi, complaintsApi, feedbackApi } from "../services/api";
import { formatDate } from "../utils/formatDate";

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [recentFeedbacks, setRecentFeedbacks] = useState([]);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const [analyticsRes, approvalsRes, feedbackRes] = await Promise.allSettled([
          analyticsApi.summary(),
          complaintsApi.pendingApprovals(),
          feedbackApi.adminList(),
        ]);
        if (analyticsRes.status === "fulfilled" && analyticsRes.value?.data) {
          setSummary(analyticsRes.value.data);
        } else {
          setError("Unable to load dashboard analytics.");
        }
        if (approvalsRes.status === "fulfilled") {
          setPendingApprovalsCount(approvalsRes.value?.count ?? approvalsRes.value?.data?.length ?? 0);
        }
        if (feedbackRes.status === "fulfilled" && Array.isArray(feedbackRes.value?.data)) {
          setRecentFeedbacks(feedbackRes.value.data);
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch dashboard analytics from server.");
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const ov = summary?.overview || {};
  const topFoodItems = summary?.topFoodItems || [];
  const bottomFoodItems = summary?.bottomFoodItems || [];
  const recentComplaints = summary?.recentComplaints || [];
  const weeklyRatingTrend = summary?.weeklyRatingTrend || [];
  const complaintsByCategory = summary?.complaintsByCategory || [];

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-50 text-secondary border border-secondary-100 text-xs font-semibold">
            <ShieldCheck size={14} />
            <span>Hostel Mess Management Console</span>
          </div>
          <h1 className="text-h1 pt-1">Admin Control Hub</h1>
          <p className="text-body-sm">
            Real-time overview of student feedback, dish performance, and mess issue resolution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <Link to="/admin/analytics" className="btn-outline text-xs">
            <TrendingUp size={15} />
            <span>Full Analytics</span>
          </Link>
          <Link to="/admin/menu" className="btn-primary text-xs">
            <CalendarDays size={15} />
            <span>Manage Weekly Menu</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <KpiGridSkeleton count={6} />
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
          {/* 6 KPI Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Registered Students"
              value={ov.totalStudents ?? 0}
              subtitle="Student accounts in database"
              icon={Users}
              accent="primary"
            />
            <KpiCard
              label="Total Feedback Responses"
              value={ov.totalFeedbackCount ?? 0}
              subtitle={`${ov.participationRate || "0.0%"} overall participation`}
              icon={ClipboardList}
              accent="secondary"
            />
            <KpiCard
              label="Today's Participation"
              value={ov.todayFeedbackCount ?? 0}
              subtitle={`${ov.todayUniqueParticipants ?? 0} unique student${(ov.todayUniqueParticipants ?? 0) === 1 ? "" : "s"} today`}
              icon={Activity}
              accent="primary"
            />
            <KpiCard
              label="Average Food Rating"
              value={(ov.averageRating ?? 0) > 0 ? `${ov.averageRating} / 5` : "0 / 5"}
              subtitle={(ov.totalFeedbackCount ?? 0) === 0 ? "No ratings yet" : "Across all submitted reviews"}
              icon={Star}
              accent="amber"
            />
            <KpiCard
              label="Pending Complaints"
              value={ov.pendingComplaints ?? 0}
              subtitle={`${ov.totalComplaints ?? 0} total tickets filed`}
              icon={MessageSquareWarning}
              accent="rose"
            />
            <KpiCard
              label="Resolved Complaints"
              value={ov.resolvedComplaints ?? 0}
              subtitle={`${ov.complaintResolutionRate || "0.0%"} resolution rate`}
              icon={CheckCircle2}
              accent="secondary"
            />
          </div>

          {/* Most Popular & Least Popular Dishes */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card space-y-3 bg-white">
              <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                <h2 className="text-h3">Most Popular Food Items</h2>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Top Rated
                </span>
              </div>
              {topFoodItems.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No dish ratings submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {topFoodItems.slice(0, 4).map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-surface-page/70 border border-border/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center text-xs font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink-primary truncate">{item.name}</p>
                          <p className="text-[11px] text-ink-muted">{item.totalVotes} review{item.totalVotes === 1 ? "" : "s"}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                        {Number(item.avgRating || 0).toFixed(1)} / 5
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card space-y-3 bg-white">
              <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                <h2 className="text-h3">Least Popular Food Items</h2>
                <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Needs Attention
                </span>
              </div>
              {bottomFoodItems.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No dish ratings submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {bottomFoodItems.map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-surface-page/70 border border-border/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 flex items-center justify-center text-xs font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink-primary truncate">{item.name}</p>
                          <p className="text-[11px] text-ink-muted">{item.totalVotes} review{item.totalVotes === 1 ? "" : "s"}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 shrink-0">
                        {Number(item.avgRating || 0).toFixed(1)} / 5
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Charts: Rating Trend & Complaint Category Distribution */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card space-y-3 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-h3">Food Rating Trends</h2>
                <span className="text-caption">Mon – Sun</span>
              </div>
              <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={weeklyRatingTrend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#5C5A54" }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1C1B19", borderRadius: "10px", border: "none", color: "#fff" }}
                    />
                    <Bar dataKey="rating" fill="#D85A30" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card space-y-3 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-h3">Complaint Category Distribution</h2>
                <span className="text-caption">{ov.totalComplaints ?? 0} total</span>
              </div>
              {complaintsByCategory.length === 0 ? (
                <p className="text-xs text-ink-muted py-14 text-center">No complaints recorded yet.</p>
              ) : (
                <div style={{ width: "100%", height: 220 }}>
                  <ResponsiveContainer>
                    <BarChart data={complaintsByCategory} layout="vertical" margin={{ top: 5, right: 16, left: 12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                      <YAxis type="category" dataKey="category" width={100} tick={{ fontSize: 11, fill: "#5C5A54" }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#1C1B19", borderRadius: "10px", border: "none", color: "#fff" }}
                      />
                      <Bar dataKey="count" fill="#0F6E56" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Recent Student Complaints & Feedback Reviews */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card space-y-3.5 bg-white">
              <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                <h2 className="text-h3">Recent Student Complaints</h2>
                <Link to="/admin/complaints" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
                  <span>Manage All</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
              {recentComplaints.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No complaints submitted yet.</p>
              ) : (
                <div className="divide-y divide-border/60">
                  {recentComplaints.map((c) => (
                    <div key={c.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-ink-primary truncate">{c.title}</p>
                        <p className="text-[11px] text-ink-muted">
                          {c.studentName} • {c.category} • {c.priority} Priority • {formatDate(c.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card space-y-3.5 bg-white">
              <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                <h2 className="text-h3 flex items-center gap-1.5">
                  <MessageSquare size={16} className="text-primary" />
                  <span>Recent Student Feedback &amp; Reviews</span>
                </h2>
                <Link to="/admin/analytics" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
                  <span>View All Reviews</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
              {recentFeedbacks.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No student feedback submitted yet.</p>
              ) : (
                <div className="divide-y divide-border/60">
                  {recentFeedbacks.slice(0, 5).map((fb) => {
                    const score = Number(fb.rating || 0);
                    const tone =
                      score >= 4
                        ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                        : score >= 3
                          ? "text-amber-800 bg-amber-50 border-amber-200"
                          : "text-rose-700 bg-rose-50 border-rose-200";
                    return (
                      <div key={fb.id} className="py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs sm:text-sm font-semibold text-ink-primary truncate">
                            {fb.foodName || "Dish Feedback"}
                          </p>
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${tone}`}>
                            <Star size={11} className="fill-current" />
                            {score}/5
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-muted capitalize">
                          {fb.userName || "Student"} • {fb.mealType || "General"} • {formatDate(fb.createdAt || fb.date)}
                        </p>
                        {fb.comment && (
                          <p className="text-xs text-ink-secondary line-clamp-2">
                            &ldquo;{fb.comment}&rdquo;
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {pendingApprovalsCount > 0 && (
        <div className="card border-amber-300 bg-amber-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <ClipboardCheck size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950">
                {pendingApprovalsCount} Staff Resolution{pendingApprovalsCount > 1 ? "s" : ""} Awaiting Your Approval
              </p>
              <p className="text-xs text-amber-800">
                Verify after-fix photos and videos before closing student complaints.
              </p>
            </div>
          </div>
          <Link to="/admin/approvals" className="btn-primary text-xs shrink-0 self-start sm:self-auto">
            Review Approvals
          </Link>
        </div>
      )}

      {/* Quick Action Navigation Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Link to="/admin/menu" className="card group hover:border-primary/40 transition-colors bg-white">
          <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary border border-primary-100 flex items-center justify-center mb-2.5">
            <CalendarDays size={18} />
          </div>
          <h3 className="text-sm font-bold text-ink-primary group-hover:text-primary transition-colors font-display flex items-center justify-between">
            <span>Manage Menu</span>
            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1">Add, edit, delete dishes, and publish weekly schedules.</p>
        </Link>

        <Link to="/admin/staff" className="card group hover:border-amber-300 transition-colors bg-white">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center mb-2.5">
            <HardHat size={18} />
          </div>
          <h3 className="text-sm font-bold text-ink-primary group-hover:text-amber-700 transition-colors font-display flex items-center justify-between">
            <span>Staff Management</span>
            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1">Create mess staff accounts, roles, and track workloads.</p>
        </Link>

        <Link to="/admin/approvals" className="card group hover:border-emerald-300 transition-colors bg-white">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-2.5">
            <ClipboardCheck size={18} />
          </div>
          <h3 className="text-sm font-bold text-ink-primary group-hover:text-emerald-700 transition-colors font-display flex items-center justify-between">
            <span>Pending Approvals ({pendingApprovalsCount})</span>
            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1">Verify staff resolution photos/videos and approve closure.</p>
        </Link>

        <Link to="/admin/complaints" className="card group hover:border-rose-300 transition-colors bg-white">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mb-2.5">
            <AlertCircle size={18} />
          </div>
          <h3 className="text-sm font-bold text-ink-primary group-hover:text-rose-600 transition-colors font-display flex items-center justify-between">
            <span>Manage Complaints</span>
            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1">Assign tickets to staff, update statuses, and respond.</p>
        </Link>

        <Link to="/admin/suggestions" className="card group hover:border-amber-300 transition-colors bg-white">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mb-2.5">
            <Lightbulb size={18} />
          </div>
          <h3 className="text-sm font-bold text-ink-primary group-hover:text-amber-600 transition-colors font-display flex items-center justify-between">
            <span>Manage Suggestions</span>
            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1">Review community suggestions and approve top-voted dishes.</p>
        </Link>
      </div>
    </div>
  );
}
