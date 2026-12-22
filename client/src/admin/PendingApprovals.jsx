import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HardHat,
  Loader2,
  RotateCcw,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { complaintsApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import EvidenceGallery from "../components/EvidenceGallery";
import { formatDate } from "../utils/formatDate";

export default function PendingApprovals() {
  const toast = useToast();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvalNotes, setApprovalNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);

  const [rejectModalTicket, setRejectModalTicket] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadPendingApprovals = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await complaintsApi.pendingApprovals();
      setApprovals(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load pending approvals.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingApprovals();
  }, []);

  const handleApprove = async (ticket) => {
    setProcessingId(ticket.id);
    try {
      await complaintsApi.approveResolution(ticket.id, {
        adminResponse: approvalNotes[ticket.id] || "",
      });
      toast.success("Resolution approved! Complaint is now officially Resolved.");
      setApprovals((prev) => prev.filter((item) => item.id !== ticket.id));
    } catch (err) {
      toast.error(err.message || "Failed to approve resolution.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalTicket) return;
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason for the staff member.");
      return;
    }

    setProcessingId(rejectModalTicket.id);
    try {
      await complaintsApi.rejectResolution(rejectModalTicket.id, {
        rejectionReason: rejectionReason.trim(),
      });
      toast.success("Resolution rejected. Complaint reopened and returned to staff.");
      setApprovals((prev) => prev.filter((item) => item.id !== rejectModalTicket.id));
      setRejectModalTicket(null);
      setRejectionReason("");
    } catch (err) {
      toast.error(err.message || "Failed to reject resolution.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      <div className="card-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            <ClipboardCheck size={14} />
            <span>Verification Required</span>
          </div>
          <h1 className="text-h1 pt-1">Pending Staff Approvals</h1>
          <p className="text-body-sm">
            Compare original student complaints with staff resolution proof before approving final closure or reopening tickets.
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl bg-white border border-border text-center shrink-0">
          <p className="text-[11px] text-ink-muted font-medium">Awaiting Review</p>
          <p className="text-2xl font-display font-bold text-amber-700">{approvals.length}</p>
        </div>
      </div>

      {error && (
        <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm flex items-center gap-2">
          <ShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white border border-border" />
          ))}
        </div>
      ) : !approvals.length ? (
        <div className="card text-center py-12 space-y-2">
          <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
          <p className="text-sm font-bold text-ink-primary">No Resolutions Pending Approval</p>
          <p className="text-xs text-ink-muted">
            When mess staff submit photo/video resolution proof, those tickets will appear here for Admin sign-off.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {approvals.map((c) => {
            const busy = processingId === c.id;
            return (
              <div key={c.id} className="card space-y-4">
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
                    </div>
                    <h3 className="text-lg font-bold font-display text-ink-primary">{c.title}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="flex items-center gap-1">
                        <User size={12} />
                        {c.studentName}
                        {c.roomNumber ? ` · Room ${c.roomNumber}` : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <HardHat size={12} className="text-amber-700" />
                        Resolved by: {c.assignedStaff?.name || "Mess Staff"} ({c.assignedStaff?.staffRole || "Staff"})
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        Submitted {formatDate(c.resolutionSubmittedAt || c.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Side-by-Side Evidence Comparison */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-surface-muted/50 border border-border/70 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      1. Original Student Complaint
                    </p>
                    <p className="text-sm text-ink-secondary whitespace-pre-line">{c.description}</p>
                    {c.evidence?.length > 0 ? (
                      <EvidenceGallery evidence={c.evidence} />
                    ) : (
                      <p className="text-xs text-ink-muted italic">No original student photos/videos attached.</p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                      2. Staff Resolution Proof
                    </p>
                    <p className="text-sm text-ink-primary whitespace-pre-line">
                      {c.resolutionDescription || "No resolution notes provided."}
                    </p>
                    {c.resolutionMedia?.length > 0 ? (
                      <EvidenceGallery evidence={c.resolutionMedia} />
                    ) : (
                      <p className="text-xs text-rose-700 italic">No resolution media uploaded.</p>
                    )}
                  </div>
                </div>

                {/* Admin Decision Controls */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-border/70">
                  <input
                    type="text"
                    value={approvalNotes[c.id] || ""}
                    onChange={(e) =>
                      setApprovalNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Optional verification note for student & staff..."
                    className="input-field text-xs flex-1"
                  />

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRejectModalTicket(c);
                        setRejectionReason("");
                      }}
                      className="btn-secondary text-xs text-rose-700 border-rose-200 hover:bg-rose-50 inline-flex items-center gap-1.5"
                    >
                      <RotateCcw size={14} />
                      <span>Reject &amp; Reopen</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApprove(c)}
                      className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700 inline-flex items-center gap-1.5"
                    >
                      {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                      <span>Approve Resolution</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 backdrop-blur-xs p-4">
          <div className="card w-full max-w-md space-y-4 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold font-display text-ink-primary">
                Reject &amp; Reopen Complaint
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalTicket(null)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-3">
              <p className="text-xs text-ink-secondary">
                Explain why the resolution for <strong>{rejectModalTicket.title}</strong> is rejected. It will be reopened and returned to{" "}
                <strong>{rejectModalTicket.assignedStaff?.name || "Mess Staff"}</strong>.
              </p>

              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Water cooler area is still leaking in photo 2. Please inspect valve again and upload fresh proof."
                className="input-field text-xs"
                maxLength={1000}
                required
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModalTicket(null)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingId === rejectModalTicket.id}
                  className="btn-primary text-xs bg-rose-600 hover:bg-rose-700 inline-flex items-center gap-1.5"
                >
                  {processingId === rejectModalTicket.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RotateCcw size={14} />
                  )}
                  <span>Confirm Reject &amp; Reopen</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
