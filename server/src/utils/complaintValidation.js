const allowedAdminStatuses = [
  "Pending",
  "Accepted",
  "Under Review",
  "In Progress",
  "RESOLVED_PENDING_APPROVAL",
  "Resolved",
  "Reopened",
  "Rejected",
];
const maxTextLength = 1000;

export const COMPLAINT_CATEGORIES = [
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

export const STAFF_ROLES = [
  "Mess Worker",
  "Mess Supervisor",
  "Mess In-Charge",
  "Cook / Chef",
  "Helper / Cleaner",
];

export const ADMIN_POSITIONS = [
  "Mess Warden",
  "Hostel Warden",
  "Mess Secretary",
  "Assistant Warden",
  "Mess Manager",
];

export const validateAdminComplaintUpdate = ({ status, adminResponse }) => {
  if (status !== undefined && !allowedAdminStatuses.includes(status)) {
    return "Status must be Pending, Under Review, Resolved, or Rejected.";
  }

  if (
    adminResponse !== undefined &&
    (typeof adminResponse !== "string" || adminResponse.length > maxTextLength)
  ) {
    return "Admin response must be text no longer than 1000 characters.";
  }

  if (status === undefined && adminResponse === undefined) {
    return "Provide a status or an admin response to update.";
  }

  return null;
};

export const validateStaffProgressUpdate = ({ note, status }) => {
  if (status !== undefined && status !== "In Progress") {
    return "Staff can only set status to In Progress here. Use resolution submission for completed fixes.";
  }

  if (typeof note !== "string" || !note.trim() || note.trim().length > maxTextLength) {
    return "Provide a progress note between 1 and 1000 characters.";
  }

  return null;
};

export const validateResolutionSubmission = ({ resolutionDescription, fileCount }) => {
  if (
    typeof resolutionDescription !== "string" ||
    !resolutionDescription.trim() ||
    resolutionDescription.trim().length > maxTextLength
  ) {
    return "Provide a resolution description between 1 and 1000 characters.";
  }

  if (!fileCount || fileCount < 1) {
    return "Please upload at least one resolution photo or video as proof.";
  }

  return null;
};

export const validateRejectionPayload = ({ rejectionReason }) => {
  if (
    typeof rejectionReason !== "string" ||
    !rejectionReason.trim() ||
    rejectionReason.trim().length > maxTextLength
  ) {
    return "Provide a clear rejection reason (1 to 1000 characters).";
  }

  return null;
};
