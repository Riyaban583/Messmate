// Semantic rating color, matching design.md: >=4 success, 2.5-4 warning, <2.5 danger
export function ratingTone(rating) {
  if (rating >= 4) return { text: "text-success", bg: "bg-success-bg" };
  if (rating >= 2.5) return { text: "text-warning", bg: "bg-warning-bg" };
  return { text: "text-danger", bg: "bg-danger-bg" };
}

export function statusTone(status) {
  const map = {
    Pending: { text: "text-warning", bg: "bg-warning-bg" },
    Accepted: { text: "text-indigo-700", bg: "bg-indigo-50" },
    "Under Review": { text: "text-info", bg: "bg-info-bg" },
    "In Progress": { text: "text-info", bg: "bg-info-bg" },
    RESOLVED_PENDING_APPROVAL: { text: "text-amber-700", bg: "bg-amber-50" },
    Resolved: { text: "text-success", bg: "bg-success-bg" },
    Reopened: { text: "text-rose-700", bg: "bg-rose-50" },
    Rejected: { text: "text-danger", bg: "bg-danger-bg" },
    Approved: { text: "text-success", bg: "bg-success-bg" },
    Implemented: { text: "text-success", bg: "bg-success-bg" },
  };
  return map[status] || { text: "text-ink-secondary", bg: "bg-surface-page" };
}

export function formatStatusLabel(status) {
  if (status === "RESOLVED_PENDING_APPROVAL") return "Resolved – Awaiting Admin Approval";
  if (status === "Resolved") return "Approved / Resolved";
  return status || "Pending";
}
