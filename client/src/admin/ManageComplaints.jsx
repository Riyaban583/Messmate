import { useState, useEffect } from "react";
import StatusBadge from "../components/StatusBadge";
import { CardSkeleton } from "../components/LoadingSkeleton";
import ConfirmModal from "../components/ConfirmModal";
import { complaintsApi, adminStaffApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, HardHat, ShieldAlert, User, Search } from "lucide-react";
import EvidenceGallery from "../components/EvidenceGallery";
import { formatDate } from "../utils/formatDate";
import { formatStatusLabel } from "../utils/ratingColor";

const statuses = [
  "Pending",
  "Accepted",
  "In Progress",
  "RESOLVED_PENDING_APPROVAL",
  "Resolved",
  "Reopened",
  "Rejected",
];
const categories = [
  "Food Quality",
  "Food Hygiene",
  "Hygiene",
  "Water Issues",
  "Cleaning",
  "Mess Infrastructure",
  "Infrastructure",
  "Taste",
  "Food Quantity",
  "Quantity",
  "Staff Behavior",
  "Timing",
  "Other",
];
const priorities = ["Low", "Medium", "High", "Urgent"];

const normalizeStatus = (status) => {
  if (!status || status === "Submitted") return "Pending";
  if (status === "Review") return "Under Review";
  return status;
};
const PAGE_SIZE = 6;

export default function ManageComplaints() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [assigningId, setAssigningId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [responseDrafts, setResponseDrafts] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const [compRes, staffRes] = await Promise.allSettled([
          complaintsApi.adminList(),
          adminStaffApi.list(),
        ]);
        if (compRes.status === "fulfilled" && compRes.value?.data) {
          setComplaints(compRes.value.data);
        } else {
          setError("Unable to load complaints.");
        }
        if (staffRes.status === "fulfilled" && staffRes.value?.staff) {
          setStaffMembers(staffRes.value.staff.filter((s) => s.isActive));
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch complaints from server.");
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();
  }, []);

  const handleAssignStaff = async (complaintId, staffId) => {
    if (!staffId) return;
    setAssigningId(complaintId);
    try {
      const res = await complaintsApi.assign(complaintId, staffId);
      const updated = res?.data;
      if (updated) {
        setComplaints((prev) =>
          prev.map((c) => (c.id === complaintId || c._id === complaintId ? updated : c))
        );
      }
      toast.success(res?.message || "Staff assigned.");
    } catch (err) {
      toast.error(err?.message || "Could not assign staff member.");
    } finally {
      setAssigningId(null);
    }
  };

  const handleUpdate = async (id, newStatus, newResponse) => {
    setUpdatingId(id);
    try {
      const res = await complaintsApi.updateStatus(id, { status: newStatus, adminResponse: newResponse });
      toast.success(res?.message || `Complaint updated to ${newStatus}`);
      const updatedComplaint = res?.data;
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === id || c._id === id ? (updatedComplaint || { ...c, status: newStatus, adminResponse: newResponse }) : c
        )
      );
      setResponseDrafts((prev) => ({ ...prev, [id]: updatedComplaint?.adminResponse ?? newResponse ?? "" }));
    } catch (err) {
      toast.error(err?.message || "Failed to update complaint on server.");
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmRemove = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await complaintsApi.adminRemove(deleteId);
      setComplaints((prev) => prev.filter((complaint) => complaint.id !== deleteId && complaint._id !== deleteId));
      setDeleteId(null);
      toast.success("Complaint and its evidence were permanently deleted.");
    } catch (err) {
      toast.error(err?.message || "Failed to delete complaint.");
    } finally {
      setDeleting(false);
    }
  };

  const visible = complaints.filter((c) => {
    const matchesStatus = filter === "All" || normalizeStatus(c.status) === filter;
    const matchesCategory = categoryFilter === "All" || c.category === categoryFilter;
    const matchesPriority = priorityFilter === "All" || c.priority === priorityFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (c.title || "").toLowerCase().includes(q) ||
      (c.description || "").toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q);
    return matchesStatus && matchesCategory && matchesPriority && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
            <ShieldAlert size={14} />
            <span>Admin Resolution Desk</span>
          </div>
          <h1 className="text-h1 pt-1">Manage Student Complaints</h1>
          <p className="text-body-sm">
            Review submitted issues, update ticket status, and provide official responses to students.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="card flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search complaints by title, category, or description..."
            className="input-field pl-9 py-2 text-xs"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {["All", ...statuses].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setFilter(s);
                setPage(1);
              }}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                filter === s
                  ? "border-primary text-white bg-primary shadow-2xs"
                  : "border-border text-ink-secondary hover:bg-surface-muted bg-surface-muted/40"
              }`}
            >
              {s === "All" ? "All" : formatStatusLabel(s)}
            </button>
          ))}
        </div>
        <select aria-label="Filter by category" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} className="input-field md:w-44 py-2 text-xs">
          <option value="All">All categories</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <select aria-label="Filter by priority" value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }} className="input-field md:w-36 py-2 text-xs">
          <option value="All">All priorities</option>
          {priorities.map((priority) => <option key={priority}>{priority}</option>)}
        </select>
      </div>

      {/* Complaints List */}
      <div className="space-y-3">
        {loading ? (
          <>
            <CardSkeleton rows={2} />
            <CardSkeleton rows={2} />
          </>
        ) : error ? (
          <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        ) : paginated.length === 0 ? (
          <div className="card text-center py-10 text-ink-muted bg-white">
            <CheckCircle2 size={36} className="mx-auto text-emerald-500 mb-1" />
            <p className="font-bold text-sm text-ink-primary">No complaints found in this filter.</p>
          </div>
        ) : (
          paginated.map((c) => {
            const complaintId = c.id || c._id;
            const responseDraft = responseDrafts[complaintId] ?? c.adminResponse ?? "";
            const isUpdating = updatingId === complaintId;
            return (
              <div key={complaintId} className="card space-y-3.5 bg-white border hover:border-border transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-border/60 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-ink-primary bg-surface-muted px-2.5 py-0.5 rounded-lg border border-border/70">
                      {c.category}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">Meal: {c.meal || "General"}</span>
                    {c.priority && (
                      <span className="text-[10px] font-bold uppercase bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200">
                        {c.priority} Priority
                      </span>
                    )}
                    {c.isAnonymous && (
                      <span className="text-[10px] font-semibold text-ink-muted bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                        Anonymous
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-ink-primary font-display pt-1">
                    {c.title || (c.description || "").slice(0, 50)}
                  </h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">&ldquo;{c.description}&rdquo;</p>
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted pt-1">
                    <User size={12} />
                    <span>
                      Submitted by <strong>{c.isAnonymous ? "Anonymous Student" : (c.studentName || c.userName || "Student")}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                    <span>{c.studentEmail || "Email unavailable"}</span>
                    <span>Room {c.roomNumber || "N/A"}</span>
                    <span>Submitted {formatDate(c.createdAt)}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <StatusBadge status={c.status} />
                </div>
              </div>

              <EvidenceGallery evidence={c.evidence} />

              {/* Staff Assignment & Resolution Proof Preview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-surface-muted/50 border border-border/70">
                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <HardHat size={14} className="text-amber-700 shrink-0" />
                  <span>
                    Assigned Staff:{" "}
                    <strong className="text-ink-primary">
                      {c.assignedStaff ? `${c.assignedStaff.name} (${c.assignedStaff.staffRole})` : "Unassigned"}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Assign staff member"
                    value={c.assignedStaffId || ""}
                    disabled={assigningId === complaintId || c.status === "Resolved"}
                    onChange={(e) => handleAssignStaff(complaintId, e.target.value)}
                    className="input-field py-1.5 px-2.5 text-xs w-52"
                  >
                    <option value="">Assign to Staff...</option>
                    {staffMembers.map((staff) => (
                      <option key={staff.id} value={staff.id}>
                        {staff.name} ({staff.staffRole})
                      </option>
                    ))}
                  </select>
                  {c.status === "RESOLVED_PENDING_APPROVAL" && (
                    <Link
                      to="/admin/approvals"
                      className="btn-primary text-xs py-1.5 px-3 whitespace-nowrap"
                    >
                      Verify Proof
                    </Link>
                  )}
                </div>
              </div>

              {(c.resolutionDescription || c.resolutionMedia?.length > 0) && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2">
                  <p className="text-xs font-bold text-amber-900">Staff Resolution Submission:</p>
                  {c.resolutionDescription && (
                    <p className="text-xs text-ink-secondary">{c.resolutionDescription}</p>
                  )}
                  <EvidenceGallery evidence={c.resolutionMedia || []} />
                </div>
              )}

              {/* Admin Response & Status Selector */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                  {["Pending", "Under Review", "Resolved", "Rejected"].map((status) => {
                    const isActive = normalizeStatus(c.status) === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={isUpdating}
                        aria-pressed={isActive}
                        onClick={() => handleUpdate(complaintId, status, responseDraft)}
                        className={`text-[11px] font-bold px-2.5 py-2 rounded-lg border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-wait ${
                          isActive
                            ? "bg-primary text-white border-primary shadow-xs"
                            : "bg-white text-ink-secondary border-border hover:bg-surface-muted"
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>

                <input
                  value={responseDraft}
                  maxLength={1000}
                  disabled={isUpdating}
                  onChange={(e) => setResponseDrafts((prev) => ({ ...prev, [complaintId]: e.target.value }))}
                  placeholder="Type official response to student ticket..."
                  className="input-field flex-1 py-2 text-xs disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={isUpdating || responseDraft === (c.adminResponse || "")}
                  onClick={() => handleUpdate(complaintId, c.status, responseDraft)}
                  className="btn-outline text-xs py-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? "Saving..." : "Save Response"}
                </button>
                <button
                  type="button"
                  disabled={isUpdating || deleting}
                  onClick={() => setDeleteId(complaintId)}
                  className="btn-danger text-xs py-2 whitespace-nowrap"
                >
                  Delete
                </button>
              </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-ink-muted">
            Page {currentPage} of {totalPages} ({visible.length} tickets)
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
      <ConfirmModal
        open={Boolean(deleteId)}
        title="Permanently Delete Complaint"
        message="This permanently removes the complaint and its uploaded evidence. This action cannot be undone."
        confirmLabel="Delete Complaint"
        loading={deleting}
        onConfirm={confirmRemove}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
