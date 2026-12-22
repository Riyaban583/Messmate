import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HardHat,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Upload,
  User,
} from "lucide-react";
import { staffApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import EvidenceGallery from "../components/EvidenceGallery";
import MediaPicker from "../components/MediaPicker";
import { formatDate } from "../utils/formatDate";

const CATEGORIES = [
  "Food Quality",
  "Food Hygiene",
  "Hygiene",
  "Water Issues",
  "Cleaning",
  "Mess Infrastructure",
  "Infrastructure",
  "Food Quantity",
  "Quantity",
  "Other",
];

const STATUS_FILTERS = [
  { value: "All", label: "All Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Accepted", label: "Accepted" },
  { value: "In Progress", label: "In Progress" },
  { value: "RESOLVED_PENDING_APPROVAL", label: "Awaiting Admin Approval" },
  { value: "Resolved", label: "Approved / Resolved" },
  { value: "Reopened", label: "Reopened" },
];

export default function StaffComplaints() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scope, setScope] = useState("all");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [acceptingId, setAcceptingId] = useState(null);
  const [activeProgressId, setActiveProgressId] = useState(null);
  const [progressNote, setProgressNote] = useState("");
  const [submittingProgress, setSubmittingProgress] = useState(false);

  const [activeResolveId, setActiveResolveId] = useState(null);
  const [resolutionDescription, setResolutionDescription] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [submittingResolution, setSubmittingResolution] = useState(false);

  const highlightedId = searchParams.get("ticket") || "";

  const loadComplaints = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.complaints();
      setComplaints(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to fetch complaints.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const replaceTicket = (updated) => {
    if (!updated) return;
    setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleAccept = async (complaintId) => {
    setAcceptingId(complaintId);
    try {
      const res = await staffApi.accept(complaintId, {});
      replaceTicket(res?.data);
      toast.success(res?.message || "Complaint accepted and assigned to you.");
    } catch (err) {
      toast.error(err.message || "Could not accept complaint.");
    } finally {
      setAcceptingId(null);
    }
  };

  const handleSubmitProgress = async (e, complaintId) => {
    e.preventDefault();
    if (!progressNote.trim()) {
      toast.error("Please enter a progress update note.");
      return;
    }
    setSubmittingProgress(true);
    try {
      const res = await staffApi.progress(complaintId, {
        note: progressNote.trim(),
        status: "In Progress",
      });
      replaceTicket(res?.data);
      toast.success("Progress update added.");
      setProgressNote("");
      setActiveProgressId(null);
    } catch (err) {
      toast.error(err.message || "Could not update progress.");
    } finally {
      setSubmittingProgress(false);
    }
  };

  const handleSubmitResolution = async (e, complaintId) => {
    e.preventDefault();
    if (!resolutionDescription.trim()) {
      toast.error("Please describe what action was taken to resolve the complaint.");
      return;
    }
    if (!resolutionFiles.length) {
      toast.error("Upload at least one photo or video showing the resolved issue.");
      return;
    }

    const formData = new FormData();
    formData.append("resolutionDescription", resolutionDescription.trim());
    resolutionFiles.forEach((file) => formData.append("media", file));

    setSubmittingResolution(true);
    setUploadProgress(0);
    try {
      const res = await staffApi.resolve(complaintId, formData, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      replaceTicket(res?.data);
      toast.success("Resolution proof submitted! Sent to Admin for verification.");
      setResolutionDescription("");
      setResolutionFiles([]);
      setActiveResolveId(null);
    } catch (err) {
      toast.error(err.message || "Failed to submit resolution proof.");
    } finally {
      setSubmittingResolution(false);
      setUploadProgress(null);
    }
  };

  const filtered = complaints.filter((c) => {
    if (highlightedId && c.id === highlightedId) return true;
    if (scope === "mine" && c.assignedStaffId !== user?.id) return false;
    if (scope === "open" && c.status !== "Pending") return false;
    if (statusFilter !== "All" && c.status !== statusFilter) return false;
    if (categoryFilter !== "All" && c.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (q) {
      const haystack = `${c.id} ${c.title} ${c.description} ${c.studentName} ${c.roomNumber} ${c.category}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-primary">Complaint Resolution Queue</h1>
          <p className="text-sm text-ink-secondary">
            Review student complaints, inspect uploaded evidence, log progress, and submit after-fix proof for Admin approval.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start flex-wrap">
          <button
            type="button"
            onClick={loadComplaints}
            disabled={loading}
            className="btn-secondary text-xs inline-flex items-center gap-1.5"
            title="Refresh complaints"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <div className="inline-flex bg-white p-1 rounded-xl border border-border">
            {[
              { id: "all", label: "All Tickets" },
              { id: "mine", label: "Assigned to Me" },
              { id: "open", label: "Open / Pending" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  scope === item.id ? "bg-primary text-white" : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by complaint ID, title, room number, or student..."
            className="input-field pl-10 text-xs py-2"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field md:w-56 text-xs py-2"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-field md:w-48 text-xs py-2"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 rounded-2xl bg-white border border-border" />
          ))}
        </div>
      ) : !filtered.length ? (
        <div className="card text-center py-12 text-ink-muted">
          <CheckCircle2 size={34} className="mx-auto text-emerald-500 mb-2" />
          <p className="text-sm font-semibold text-ink-primary">No matching complaints found</p>
          <p className="text-xs text-ink-muted mt-1">Adjust your filters or check back when new complaints arrive.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => {
            const isAssignedToMe = c.assignedStaffId === user?.id;
            const isAssignedOther = Boolean(c.assignedStaffId && !isAssignedToMe);
            const canAccept = !c.assignedStaffId && (c.status === "Pending" || c.status === "Reopened");
            const canWork =
              isAssignedToMe &&
              ["Accepted", "In Progress", "Reopened", "Under Review"].includes(c.status);
            const isHighlighted = highlightedId === c.id;

            return (
              <div
                key={c.id}
                className={`card space-y-4 transition-all ${
                  isHighlighted ? "ring-2 ring-primary border-primary" : ""
                }`}
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-border/70 pb-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-surface-muted text-ink-secondary border border-border/70">
                        {c.id}
                      </span>
                      <StatusBadge status={c.status} />
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-surface-muted text-ink-primary">
                        {c.category}
                      </span>
                      {c.priority && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            c.priority === "Urgent" || c.priority === "High"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-surface-muted text-ink-secondary"
                          }`}
                        >
                          {c.priority} Priority
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold font-display text-ink-primary">{c.title}</h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="flex items-center gap-1">
                        <User size={12} />
                        {c.studentName || "Student"}
                        {c.roomNumber ? ` · Room ${c.roomNumber}` : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {formatDate(c.createdAt)}
                      </span>
                      <span>Meal: {c.meal || "General"}</span>
                      {c.assignedStaff && (
                        <span className="flex items-center gap-1 font-semibold text-ink-primary">
                          <HardHat size={12} className="text-amber-700" />
                          Assigned: {c.assignedStaff.name}
                          {isAssignedToMe ? " (You)" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canAccept && (
                      <button
                        type="button"
                        onClick={() => handleAccept(c.id)}
                        disabled={acceptingId === c.id}
                        className="btn-primary text-xs inline-flex items-center gap-1.5"
                      >
                        {acceptingId === c.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        <span>Accept Complaint</span>
                      </button>
                    )}

                    {canWork && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProgressId(activeProgressId === c.id ? null : c.id);
                            setActiveResolveId(null);
                          }}
                          className="btn-secondary text-xs inline-flex items-center gap-1.5"
                        >
                          <MessageSquarePlus size={14} />
                          <span>Update Progress</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveResolveId(activeResolveId === c.id ? null : c.id);
                            setActiveProgressId(null);
                            setResolutionDescription(c.resolutionDescription || "");
                            setResolutionFiles([]);
                          }}
                          className="btn-primary text-xs inline-flex items-center gap-1.5"
                        >
                          <Upload size={14} />
                          <span>
                            {c.status === "Reopened" ? "Resubmit Resolution Proof" : "Submit Resolution Proof"}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Rejection Banner when Reopened */}
                {c.status === "Reopened" && c.rejectionReason && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
                    <RotateCcw size={16} className="text-rose-700 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-bold text-rose-900">Resolution Rejected by Admin – Reopened</p>
                      <p className="text-rose-800 mt-0.5">{c.rejectionReason}</p>
                    </div>
                  </div>
                )}

                {/* Original Complaint Description & Student Media (Read-only) */}
                <div className="space-y-3">
                  <p className="text-sm text-ink-secondary whitespace-pre-line">{c.description}</p>
                  {c.evidence?.length > 0 && (
                    <div className="p-3 rounded-xl bg-surface-muted/40 border border-border/60">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-2">
                        Original Student Evidence (Permanent Record)
                      </p>
                      <EvidenceGallery evidence={c.evidence} />
                    </div>
                  )}
                </div>

                {/* Staff Progress Updates Timeline */}
                {c.progressUpdates?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-surface-muted/50 border border-border/60 space-y-2">
                    <p className="text-xs font-bold text-ink-primary">Activity &amp; Progress Timeline</p>
                    <div className="space-y-2">
                      {c.progressUpdates.map((entry, idx) => (
                        <div key={idx} className="flex items-start justify-between gap-3 text-xs border-l-2 border-primary/50 pl-3">
                          <div>
                            <span className="font-semibold text-ink-primary">
                              {entry.updatedByName || "Staff"} ({entry.updatedByRole || "Staff"})
                            </span>{" "}
                            <span className="text-ink-muted">· {entry.status}</span>
                            <p className="text-ink-secondary mt-0.5">{entry.note}</p>
                          </div>
                          <span className="text-[11px] text-ink-muted shrink-0">
                            {entry.updatedAt ? new Date(entry.updatedAt).toLocaleString() : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submitted Resolution Proof Section */}
                {(c.resolutionDescription || c.resolutionMedia?.length > 0) && (
                  <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-ink-primary">
                        Submitted Staff Resolution Proof
                      </p>
                      {c.resolutionSubmittedAt && (
                        <span className="text-[11px] text-ink-muted">
                          Submitted {new Date(c.resolutionSubmittedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    {c.resolutionDescription && (
                      <p className="text-xs text-ink-secondary">{c.resolutionDescription}</p>
                    )}
                    <EvidenceGallery evidence={c.resolutionMedia || []} />
                    {c.status === "RESOLVED_PENDING_APPROVAL" && (
                      <p className="text-[11px] font-medium text-amber-800">
                        Waiting for Admin verification. Only Admin can grant final approval.
                      </p>
                    )}
                  </div>
                )}

                {isAssignedOther && c.status !== "Resolved" && (
                  <p className="text-xs text-ink-muted italic">
                    Assigned to {c.assignedStaff?.name || "another staff member"}.
                  </p>
                )}

                {/* Progress Note Form */}
                {activeProgressId === c.id && canWork && (
                  <form
                    onSubmit={(e) => handleSubmitProgress(e, c.id)}
                    className="p-4 rounded-xl bg-surface-muted border border-border space-y-3"
                  >
                    <label className="block text-xs font-bold text-ink-primary">
                      Log Progress Update (sets status to In Progress)
                    </label>
                    <textarea
                      rows={2}
                      value={progressNote}
                      onChange={(e) => setProgressNote(e.target.value)}
                      placeholder="Describe the repair/cleaning step currently underway..."
                      className="input-field text-xs"
                      maxLength={1000}
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveProgressId(null)}
                        className="btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingProgress}
                        className="btn-primary text-xs inline-flex items-center gap-1.5"
                      >
                        {submittingProgress ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Send size={14} />
                        )}
                        <span>Save Progress</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Resolution Proof Submission Form */}
                {activeResolveId === c.id && canWork && (
                  <form
                    onSubmit={(e) => handleSubmitResolution(e, c.id)}
                    className="p-4 rounded-xl bg-primary-50/40 border border-primary/30 space-y-4"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-ink-primary">
                        Submit Resolution Proof for Admin Verification
                      </h4>
                      <p className="text-xs text-ink-secondary">
                        Upload after-fix photos or videos and explain what action was taken. Status will move to Resolved – Awaiting Admin Approval.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                        Resolution Description <span className="text-danger">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={resolutionDescription}
                        onChange={(e) => setResolutionDescription(e.target.value)}
                        placeholder="Explain clearly how the issue was inspected and resolved..."
                        className="input-field text-xs"
                        maxLength={1000}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                        After-Resolution Photos / Videos <span className="text-danger">*</span>
                      </label>
                      <MediaPicker
                        files={resolutionFiles}
                        onChange={setResolutionFiles}
                        uploadProgress={uploadProgress}
                        disabled={submittingResolution}
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveResolveId(null)}
                        disabled={submittingResolution}
                        className="btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingResolution}
                        className="btn-primary text-xs inline-flex items-center gap-1.5"
                      >
                        {submittingResolution ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Upload size={14} />
                        )}
                        <span>
                          {submittingResolution ? "Uploading Proof..." : "Submit for Admin Approval"}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
