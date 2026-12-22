import { useState, useEffect } from "react";
import { Plus, Search, CheckCircle2, ShieldAlert, Lock, AlertCircle } from "lucide-react";
import ComplaintCard from "../components/ComplaintCard";
import { CardSkeleton } from "../components/LoadingSkeleton";
import { complaintsApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import MediaPicker from "../components/MediaPicker";

const categories = [
  "Food Quality",
  "Food Hygiene",
  "Water Issues",
  "Cleaning",
  "Mess Infrastructure",
  "Food Quantity",
  "Staff Behavior",
  "Timing",
  "Other",
];
const meals = ["Breakfast", "Lunch", "Snacks", "Dinner", "General"];
const priorities = ["Low", "Medium", "High", "Urgent"];
const PAGE_SIZE = 6;

export default function Complaints() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  
  const [form, setForm] = useState({
    title: "",
    category: categories[0],
    meal: meals[1],
    description: "",
    priority: "Medium",
    isAnonymous: false,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [media, setMedia] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const res = await complaintsApi.mine();
        if (res?.data) {
          setComplaints(res.data);
        } else {
          setLoadError("Unable to load complaints.");
        }
      } catch (err) {
        setLoadError(err?.message || "Failed to connect to server.");
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setError("Please provide both a title and detailed description.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, String(value)));
      media.forEach((file) => payload.append("media", file));
      setUploadProgress(media.length ? 0 : null);
      const res = await complaintsApi.submit(payload, {
        onUploadProgress: (event) => {
          if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        },
      });
      if (res?.data) {
        setComplaints((prev) => [res.data, ...prev]);
        toast.success(res.message || "Complaint ticket submitted successfully!");
        setForm({ title: "", category: categories[0], meal: meals[1], description: "", priority: "Medium", isAnonymous: false });
        setMedia([]);
        setUploadProgress(null);
        setShowForm(false);
      }
    } catch (err) {
      const msg = err?.message || "Failed to submit complaint to server. Please check backend connection.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    const titleMatch = (c.title || "").toLowerCase().includes(searchQuery.toLowerCase());
    const descMatch = (c.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const catMatch = (c.category || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSearch = titleMatch || descMatch || catMatch;
    const rawStatus = c.status || "Pending";
    const normalizedStatus = rawStatus === "Submitted" ? "Pending" : rawStatus;
    const matchesStatus = statusFilter === "all" || normalizedStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedComplaints = filteredComplaints.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold">
            <ShieldAlert size={14} />
            <span>Official Mess Issue Tracker</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink-primary pt-1">Complaints & Grievances</h1>
          <p className="text-sm text-ink-secondary">
            Report food quality, hygiene, or service issues and track real-time resolution from mess staff.
          </p>
        </div>

        <button onClick={() => setShowForm((s) => !s)} className="btn-primary shadow-md self-start md:self-auto">
          <Plus size={18} />
          <span>File New Complaint Ticket</span>
        </button>
      </div>

      {/* New Complaint Form */}
      {showForm && (
        <form onSubmit={submit} className="card space-y-4 border-2 border-primary/30 bg-white shadow-xl animate-slide-up">
          <h2 className="text-lg font-bold font-display text-ink-primary border-b border-border/70 pb-2">
            Submit Mess Grievance Ticket
          </h2>

          <div>
            <label className="text-xs font-bold block mb-1">Issue Title *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary"
              placeholder="e.g. Undercooked Rice / Unwashed Cutlery at Breakfast Counter"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold block mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">Affected Meal *</label>
              <select
                value={form.meal}
                onChange={(e) => setForm({ ...form, meal: e.target.value })}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
              >
                {meals.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Detailed Description *</label>
            <textarea
              required
              maxLength={1000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full bg-surface-muted/40 border border-border rounded-xl p-3 text-sm focus:outline-none focus:border-primary"
              placeholder="Explain the problem clearly (e.g. temperature, hygiene issue, counter delay)..."
            />
          </div>

          <MediaPicker files={media} onChange={setMedia} uploadProgress={uploadProgress} disabled={submitting} />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <label className="text-xs font-bold block mb-1.5">Priority Level</label>
              <div className="flex gap-2">
                {priorities.map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setForm({ ...form, priority: p })}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                      form.priority === p
                        ? "border-primary text-white bg-primary shadow-xs"
                        : "border-border text-ink-secondary bg-surface-muted"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-ink-secondary cursor-pointer select-none bg-surface-muted p-2 rounded-xl border border-border/70">
              <input
                type="checkbox"
                checked={form.isAnonymous}
                onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <Lock size={14} className="text-ink-muted" />
              <span>Submit Anonymously</span>
            </label>
          </div>

          {error && <p className="text-xs font-bold text-danger">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline text-xs">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary text-xs shadow-md">
              <span>{submitting ? "Submitting..." : "Submit Complaint Ticket"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search Bar */}
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search submitted complaints..."
            className="w-full bg-surface-muted/40 border border-border/80 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-primary focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Tickets" },
            { id: "Pending", label: "Pending" },
            { id: "Accepted", label: "Accepted" },
            { id: "In Progress", label: "In Progress" },
            { id: "RESOLVED_PENDING_APPROVAL", label: "Awaiting Approval" },
            { id: "Resolved", label: "Approved / Resolved" },
            { id: "Reopened", label: "Reopened" },
            { id: "Rejected", label: "Rejected" },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st.id
                  ? "bg-primary-50 text-primary border-primary-200"
                  : "bg-white text-ink-secondary border-border/80 hover:bg-surface-muted"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        {loading ? (
          <>
            <CardSkeleton rows={2} />
            <CardSkeleton rows={2} />
          </>
        ) : loadError ? (
          <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{loadError}</span>
          </div>
        ) : paginatedComplaints.length === 0 ? (
          <div className="card text-center py-12 text-ink-muted space-y-1.5 bg-white">
            <CheckCircle2 size={36} className="mx-auto text-emerald-500 mb-1" />
            <p className="font-bold text-ink-primary text-sm">No complaints found.</p>
            <p className="text-xs">No complaint tickets match this view.</p>
          </div>
        ) : (
          paginatedComplaints.map((c) => <ComplaintCard key={c.id || c._id} complaint={c} />)
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-ink-muted">
            Page {currentPage} of {totalPages} ({filteredComplaints.length} tickets)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-outline text-xs py-1.5 px-3"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-outline text-xs py-1.5 px-3"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
