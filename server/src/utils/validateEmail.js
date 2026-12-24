export function isCollegeStudentEmail(email) {
  if (!email || typeof email !== "string") return false;

  const cleanEmail = email.trim().toLowerCase();
  return /^[a-z][a-z]*(?:[._-][a-z][a-z]*)*\.(23|24|25|26)[a-z]{2,10}[0-9]{2,6}@rtu\.ac\.in$/.test(cleanEmail);
}
