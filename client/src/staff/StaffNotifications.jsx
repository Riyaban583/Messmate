import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Clock, ExternalLink } from "lucide-react";
import { notificationsApi } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function StaffNotifications() {
  const navigate = useNavigate();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await notificationsApi.list({ limit: 60 });
      setNotifications(res?.notifications || []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationsApi.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
      } catch {
        // silent
      }
    }
    if (notif.complaintId) {
      navigate(`/staff/complaints?ticket=${encodeURIComponent(notif.complaintId)}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err.message || "Failed to update notifications.");
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible = filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-primary">Staff Notifications</h1>
          <p className="text-sm text-ink-secondary">
            Real-time updates for assigned complaints, new tickets, and admin approval decisions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === "all" ? "bg-primary text-white" : "text-ink-secondary"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === "unread" ? "bg-primary text-white" : "text-ink-secondary"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="btn-secondary text-xs inline-flex items-center gap-1.5"
            >
              <CheckCheck size={14} />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      {error && <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm">{error}</div>}

      <div className="card p-0 overflow-hidden divide-y divide-border/70">
        {loading ? (
          <div className="p-8 text-center text-sm text-ink-muted">Loading notifications...</div>
        ) : !visible.length ? (
          <div className="p-12 text-center space-y-2">
            <Bell size={28} className="mx-auto text-ink-muted" />
            <p className="text-sm font-semibold text-ink-primary">No notifications to display</p>
            <p className="text-xs text-ink-muted">
              You&apos;ll be notified here whenever a complaint is submitted, assigned, approved, or reopened.
            </p>
          </div>
        ) : (
          visible.map((notif) => (
            <button
              key={notif.id}
              type="button"
              onClick={() => handleMarkRead(notif)}
              className={`w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-surface-muted/50 transition-colors cursor-pointer ${
                !notif.isRead ? "bg-primary-50/40" : "bg-white"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!notif.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                  <p className="text-sm font-bold text-ink-primary">{notif.title}</p>
                </div>
                <p className="text-xs text-ink-secondary">{notif.message}</p>
                <p className="text-[11px] text-ink-muted flex items-center gap-1">
                  <Clock size={11} />
                  {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : ""}
                </p>
              </div>
              {notif.complaintId && (
                <span className="text-xs font-semibold text-primary inline-flex items-center gap-1 shrink-0 mt-1">
                  <span>View Ticket</span>
                  <ExternalLink size={12} />
                </span>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
