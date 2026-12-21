const allowedStatuses = ["Pending", "Under Review", "Resolved", "Rejected"];
const maxAdminResponseLength = 1000;

export const validateAdminComplaintUpdate = ({ status, adminResponse }) => {
  if (status !== undefined && !allowedStatuses.includes(status)) {
    return "Status must be Pending, Under Review, Resolved, or Rejected.";
  }

  if (
    adminResponse !== undefined &&
    (typeof adminResponse !== "string" || adminResponse.length > maxAdminResponseLength)
  ) {
    return "Admin response must be text no longer than 1000 characters.";
  }

  if (status === undefined && adminResponse === undefined) {
    return "Provide a status or an admin response to update.";
  }

  return null;
};
