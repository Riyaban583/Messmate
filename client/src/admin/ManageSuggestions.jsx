import { useState, useEffect } from "react";
import StatusBadge from "../components/StatusBadge";
import ConfirmModal from "../components/ConfirmModal";
import { CardSkeleton } from "../components/LoadingSkeleton";
import { suggestionsApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { Lightbulb, ThumbsUp, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import EvidenceGallery from "../components/EvidenceGallery";
import { formatDate } from "../utils/formatDate";

const statuses = ["Under Review", "Approved", "Rejected", "Implemented"];

export default function ManageSuggestions() {
  const toast = useToast();
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await suggestionsApi.list();
        if (res?.data) {
          setSuggestions(res.data);
        } else {
          setError("Unable to load suggestions.");
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch suggestions from server.");
      } finally {
        setLoading(false);
      }
    };

    fetchSuggestions();
  }, []);

  const handleUpdate = async (id, status, adminComment) => {
    setUpdatingId(id);
    try {
      const res = await suggestionsApi.adminUpdate(id, { status, adminComment });
      toast.success(res?.message || `Suggestion status updated to ${status}`);
      setSuggestions((prev) =>
        prev.map((s) => (s.id === id || s._id === id ? (res?.data || { ...s, status, adminComment }) : s))
      );
      setCommentDrafts((prev) => ({ ...prev, [id]: res?.data?.adminComment ?? adminComment }));
    } catch (err) {
      toast.error(err?.message || "Failed to update suggestion on server.");
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmRemove = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await suggestionsApi.adminRemove(deleteId);
      toast.success("Suggestion removed.");
      setSuggestions((prev) => prev.filter((s) => s.id !== deleteId && s._id !== deleteId));
      setDeleteId(null);
    } catch (err) {
      toast.error(err?.message || "Failed to remove suggestion on server.");
    } finally {
      setDeleting(false);
    }
  };

  const sorted = [...suggestions].sort((a, b) => (b.upvoteCount ?? b.votes ?? 0) - (a.upvoteCount ?? a.votes ?? 0));

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            <Lightbulb size={14} className="text-amber-600" />
            <span>Community Demand Review</span>
          </div>
          <h1 className="text-h1 pt-1">Manage Food Suggestions</h1>
          <p className="text-body-sm">
            Sorted by upvotes — approve student requested dishes for inclusion in next week&apos;s menu.
          </p>
        </div>
      </div>

      {/* Suggestions List */}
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
        ) : sorted.length === 0 ? (
          <div className="card text-center py-10 text-ink-muted bg-white">
            <CheckCircle2 size={36} className="mx-auto text-emerald-500 mb-1" />
            <p className="font-bold text-sm text-ink-primary">No food suggestions submitted yet.</p>
          </div>
        ) : (
          sorted.map((s) => (
            <div key={s.id || s._id} className="card space-y-3 bg-white border hover:border-border transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold font-display text-ink-primary">{s.title || s.foodName}</h3>
                    <span className="text-xs font-semibold text-ink-secondary bg-surface-muted px-2.5 py-0.5 rounded-full border border-border/70">
                      {s.category}
                    </span>
                    {s.dietary && (
                      <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
                        {s.dietary}
                      </span>
                    )}
                  </div>
                  {s.description && <p className="text-xs text-ink-secondary">&ldquo;{s.description}&rdquo;</p>}
                  <p className="text-[11px] text-ink-muted">
                    Suggested by <strong>{s.submittedBy || "Student"}</strong>
                    {" · "}{formatDate(s.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-primary-50 px-3 py-1.5 rounded-xl border border-primary-100">
                    <ThumbsUp size={13} />
                    {s.upvoteCount ?? s.votes ?? 0} Upvotes
                  </span>
                  <StatusBadge status={s.status} />
                </div>
              </div>

              <EvidenceGallery evidence={s.evidence} />

              {/* Controls & Response */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <select
                  value={s.status}
                  disabled={updatingId === (s.id || s._id)}
                  onChange={(e) => handleUpdate(s.id || s._id, e.target.value, commentDrafts[s.id || s._id] ?? s.adminComment ?? "")}
                  className="input-field sm:w-44 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  {statuses.map((st) => (
                    <option key={st}>{st}</option>
                  ))}
                </select>

                <input
                  value={commentDrafts[s.id || s._id] ?? s.adminComment ?? ""}
                  maxLength={500}
                  disabled={updatingId === (s.id || s._id)}
                  onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [s.id || s._id]: e.target.value }))}
                  placeholder="Add admin comment (e.g. Added to Saturday Dinner menu)..."
                  className="input-field flex-1 py-2 text-xs disabled:opacity-60"
                />

                <button
                  type="button"
                  disabled={
                    updatingId === (s.id || s._id) ||
                    (commentDrafts[s.id || s._id] ?? s.adminComment ?? "") === (s.adminComment || "")
                  }
                  onClick={() => handleUpdate(s.id || s._id, s.status, commentDrafts[s.id || s._id] ?? "")}
                  className="btn-outline text-xs py-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updatingId === (s.id || s._id) ? "Saving..." : "Save Note"}
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteId(s.id || s._id)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
                  title="Remove suggestion"
                >
                  <Trash2 size={14} />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete Food Suggestion"
        message="Are you sure you want to permanently delete this community suggestion?"
        confirmLabel="Delete Suggestion"
        loading={deleting}
        onConfirm={confirmRemove}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
