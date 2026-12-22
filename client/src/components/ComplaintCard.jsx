import React from "react";
import { CheckCircle2, Clock, HardHat, MessageSquare, RotateCcw } from "lucide-react";
import { formatDate } from "../utils/formatDate";
import { formatStatusLabel } from "../utils/ratingColor";
import StatusBadge from "./StatusBadge";
import EvidenceGallery from "./EvidenceGallery";

const JOURNEY_STEPS = [
  { step: 1, key: "Pending", label: "Pending" },
  { step: 2, key: "Accepted", label: "Accepted" },
  { step: 3, key: "In Progress", label: "In Progress" },
  { step: 4, key: "RESOLVED_PENDING_APPROVAL", label: "Awaiting Admin Approval" },
  { step: 5, key: "Resolved", label: "Approved / Resolved" },
];

const resolveStepIndex = (status) => {
  if (status === "Resolved") return 5;
  if (status === "RESOLVED_PENDING_APPROVAL") return 4;
  if (status === "In Progress" || status === "Under Review") return 3;
  if (status === "Accepted") return 2;
  return 1;
};

export default function ComplaintCard({ complaint }) {
  const status = !complaint.status || complaint.status === "Submitted" ? "Pending" : complaint.status;
  const isRejected = status === "Rejected";
  const isReopened = status === "Reopened";
  const currentStep = resolveStepIndex(status);

  return (
    <div className="card space-y-3.5 border hover:border-border transition-all duration-200 bg-white">
      {/* Header Info */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {complaint.id && (
              <span className="font-mono text-[11px] text-ink-muted bg-surface-muted px-2 py-0.5 rounded-md border border-border/70">
                {complaint.id}
              </span>
            )}
            <span className="text-xs font-bold text-ink-primary bg-surface-muted px-2.5 py-0.5 rounded-lg border border-border/70">
              {complaint.category}
            </span>
            <span className="text-xs font-semibold text-ink-muted">Meal: {complaint.meal || "General"}</span>

            {complaint.priority && (
              <span
                className={`text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full border shadow-2xs ${
                  complaint.priority === "Urgent"
                    ? "bg-rose-100 text-rose-800 border-rose-300"
                    : complaint.priority === "High"
                    ? "bg-amber-100 text-amber-800 border-amber-300"
                    : "bg-surface-muted text-ink-secondary border-border/70"
                }`}
              >
                {complaint.priority} Priority
              </span>
            )}

            {complaint.isAnonymous && (
              <span className="text-[10px] font-semibold text-ink-muted bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                Anonymous
              </span>
            )}
          </div>

          <h3 className="text-base font-bold text-ink-primary font-display">{complaint.title}</h3>
          <p className="text-sm text-ink-secondary leading-relaxed">&ldquo;{complaint.description}&rdquo;</p>
        </div>

        <div className="text-right shrink-0">
          <span className="text-xs font-medium text-ink-muted flex items-center gap-1">
            <Clock size={13} />
            {formatDate(complaint.createdAt || complaint.date)}
          </span>
        </div>
      </div>

      {/* Status Pill & Assigned Staff */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={status} />
        {complaint.assignedStaff && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary bg-surface-muted px-3 py-1 rounded-full border border-border/70">
            <HardHat size={13} className="text-amber-700" />
            Assigned to {complaint.assignedStaff.name} ({complaint.assignedStaff.staffRole})
          </span>
        )}
      </div>

      {/* Complaint Resolution Journey */}
      <div className="bg-surface-page/70 p-3 rounded-xl border border-border/60 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-ink-muted uppercase tracking-wider">
          <span>Complaint Tracking Journey</span>
          <span className="text-primary font-extrabold">{formatStatusLabel(status)}</span>
        </div>

        {isRejected ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            This complaint was reviewed and closed/rejected by mess management.
          </p>
        ) : isReopened ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 flex items-start gap-2">
            <RotateCcw size={14} className="text-rose-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Reopened for Further Action</p>
              {complaint.rejectionReason && (
                <p className="mt-0.5 text-rose-800">{complaint.rejectionReason}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center">
            {JOURNEY_STEPS.map((s) => {
              const isPassed = s.step <= currentStep;
              const isCurrent = s.step === currentStep;
              return (
                <div
                  key={s.step}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                    isCurrent
                      ? "bg-primary text-white border-primary shadow-xs"
                      : isPassed
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-white text-ink-muted border-border/60"
                  }`}
                >
                  {s.label}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Original Student Evidence */}
      <EvidenceGallery evidence={complaint.evidence} />

      {/* Staff Progress Timeline */}
      {complaint.progressUpdates?.length > 0 && (
        <div className="bg-surface-muted/50 border border-border/70 p-3 rounded-xl space-y-2">
          <p className="text-xs font-bold text-ink-primary">Resolution Updates &amp; Timeline</p>
          <div className="space-y-1.5">
            {complaint.progressUpdates.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 text-xs border-l-2 border-primary/50 pl-2.5"
              >
                <div>
                  <span className="font-semibold text-ink-primary">
                    {entry.updatedByName || "Mess Team"}
                  </span>{" "}
                  <span className="text-ink-muted">· {formatStatusLabel(entry.status)}</span>
                  <p className="text-ink-secondary">{entry.note}</p>
                </div>
                <span className="text-[10px] text-ink-muted shrink-0">
                  {entry.updatedAt ? new Date(entry.updatedAt).toLocaleString() : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Staff Resolution Proof */}
      {(complaint.resolutionDescription || complaint.resolutionMedia?.length > 0) && (
        <div className="bg-emerald-50/50 border border-emerald-200/80 p-3.5 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-700" />
              Staff Resolution Proof &amp; Notes
            </p>
            {complaint.resolutionSubmittedAt && (
              <span className="text-[11px] text-ink-muted">
                {new Date(complaint.resolutionSubmittedAt).toLocaleString()}
              </span>
            )}
          </div>
          {complaint.resolutionDescription && (
            <p className="text-xs text-ink-primary leading-normal">
              &ldquo;{complaint.resolutionDescription}&rdquo;
            </p>
          )}
          <EvidenceGallery evidence={complaint.resolutionMedia || []} />
        </div>
      )}

      {/* Admin Official Response */}
      {complaint.adminResponse && (
        <div className="bg-amber-50/80 border border-amber-200 p-3 rounded-xl text-xs space-y-1">
          <p className="font-bold text-amber-900 flex items-center gap-1.5">
            <MessageSquare size={14} className="text-amber-700" />
            Mess Management Response:
          </p>
          <p className="text-ink-primary text-xs pl-5 font-medium leading-normal">
            &ldquo;{complaint.adminResponse}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
