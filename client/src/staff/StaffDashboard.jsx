import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  ShieldCheck,
  Utensils,
  Wrench,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { staffApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import StatusBadge from "../components/StatusBadge";

const getItemName = (item) => (typeof item === "string" ? item : item?.name || "");

export default function StaffDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [todayMenu, setTodayMenu] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      setLoading(true);
      setError("");
      try {
        const [statsRes, menuRes, compRes] = await Promise.all([
          staffApi.stats(),
          staffApi.todayMenu(),
          staffApi.complaints(),
        ]);
        if (!active) return;
        setStats(statsRes?.stats || null);
        setTodayMenu(menuRes?.data || null);
        setRecentComplaints((compRes?.data || []).slice(0, 5));
      } catch (err) {
        if (!active) return;
        setError(err.message || "Unable to load staff dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 rounded-2xl bg-white border border-border" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-border" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-white border border-border" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Assigned to You",
      value: stats?.totalAssigned ?? 0,
      icon: ClipboardList,
      tone: "text-ink-primary bg-surface-muted",
    },
    {
      label: "Open / Pending",
      value: stats?.pendingComplaints ?? 0,
      icon: AlertCircle,
      tone: "text-amber-700 bg-amber-50",
    },
    {
      label: "In Progress",
      value: stats?.inProgressComplaints ?? 0,
      icon: Wrench,
      tone: "text-sky-700 bg-sky-50",
    },
    {
      label: "Awaiting Admin Approval",
      value: stats?.awaitingApproval ?? 0,
      icon: Clock,
      tone: "text-orange-700 bg-orange-50",
    },
    {
      label: "Approved & Closed",
      value: stats?.approvedComplaints ?? 0,
      icon: CheckCircle2,
      tone: "text-emerald-700 bg-emerald-50",
    },
  ];

  const meals = todayMenu?.meals || {};
  const mealSections = [
    { key: "breakfast", label: "Breakfast" },
    { key: "lunch", label: "Lunch" },
    { key: "snacks", label: "Evening Snacks" },
    { key: "dinner", label: "Dinner" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="card-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary bg-primary-50 px-2.5 py-1 rounded-full mb-2">
            <ShieldCheck size={12} />
            {user?.staffRole || "Mess Staff"}
          </span>
          <h1 className="text-2xl font-display font-bold text-ink-primary">
            Welcome back, {user?.name || "Staff Member"}
          </h1>
          <p className="text-sm text-ink-secondary">
            Track student complaints, upload after-resolution evidence, and verify today&apos;s mess schedule.
          </p>
        </div>

        <Link to="/staff/complaints" className="btn-primary text-xs shrink-0 inline-flex items-center gap-1.5">
          <span>Manage Complaints</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {error && (
        <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm">{error}</div>
      )}

      {(stats?.reopenedComplaints || 0) > 0 && (
        <div className="card border-rose-200 bg-rose-50/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <RotateCcw size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-rose-900">
                {stats.reopenedComplaints} Reopened Complaint{stats.reopenedComplaints > 1 ? "s" : ""} Need Attention
              </p>
              <p className="text-xs text-rose-700">
                Admin rejected a submitted resolution and requested follow-up work. Review feedback and resubmit proof.
              </p>
            </div>
          </div>
          <Link
            to="/staff/complaints?status=Reopened"
            className="text-xs font-semibold text-rose-800 hover:underline shrink-0"
          >
            View Reopened
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.tone}`}>
                  <Icon size={16} />
                </div>
              </div>
              <p className="text-2xl font-display font-bold text-ink-primary">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts & Today's Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="card lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-display text-ink-primary">Complaint Status Overview</h2>
              <p className="text-xs text-ink-muted">Live breakdown across all hostel mess complaints</p>
            </div>
            <span className="text-xs font-semibold text-ink-secondary">
              Total: {stats?.totalComplaints ?? 0}
            </span>
          </div>

          {stats?.statusBreakdown?.some((d) => d.value > 0) ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.statusBreakdown} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DC" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5C5852" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5C5852" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E8E4DC",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="value" fill="#D85A30" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-sm text-ink-muted bg-surface-muted/40 rounded-xl border border-dashed border-border">
              No complaints recorded yet.
            </div>
          )}
        </div>

        <div className="card lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                <Utensils size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-ink-primary">Today&apos;s Mess Menu</h2>
                <p className="text-xs text-ink-muted">{todayMenu?.day || "Today"} (Read-only)</p>
              </div>
            </div>
            <Link to="/staff/menu" className="text-xs font-semibold text-primary hover:underline">
              Full Menu
            </Link>
          </div>

          <div className="space-y-2.5">
            {mealSections.map(({ key, label }) => {
              const items = (meals[key]?.items || []).map(getItemName).filter(Boolean);
              return (
                <div key={key} className="p-3 rounded-xl bg-surface-muted/50 border border-border/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-ink-primary">{label}</span>
                    <span className="text-[11px] text-ink-muted">{meals[key]?.time || ""}</span>
                  </div>
                  <p className="text-xs text-ink-secondary line-clamp-2">
                    {items.length ? items.join(", ") : "No items published yet."}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Complaints Feed */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-display text-ink-primary">Latest Student Complaints</h2>
            <p className="text-xs text-ink-muted">Accept open tickets and submit resolution media once fixed</p>
          </div>
          <Link to="/staff/complaints" className="text-xs font-semibold text-primary hover:underline">
            View all complaints
          </Link>
        </div>

        {!recentComplaints.length ? (
          <div className="text-center py-8 text-sm text-ink-muted">No student complaints right now.</div>
        ) : (
          <div className="divide-y divide-border/70">
            {recentComplaints.map((c) => (
              <div
                key={c.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={c.status} />
                    <span className="text-xs font-semibold text-ink-secondary">{c.category}</span>
                    <span className="text-[11px] text-ink-muted">
                      · {c.priority} Priority · {c.studentName}
                      {c.roomNumber ? ` (Room ${c.roomNumber})` : ""}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink-primary">{c.title}</p>
                  <p className="text-xs text-ink-secondary line-clamp-1">{c.description}</p>
                </div>
                <Link
                  to={`/staff/complaints?ticket=${encodeURIComponent(c.id)}`}
                  className="text-xs font-semibold text-primary hover:text-primary-hover shrink-0 inline-flex items-center gap-1"
                >
                  <span>Open Ticket</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
