import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { isValidPassword } from "../config/auth.js";
import { STAFF_ROLES } from "../utils/complaintValidation.js";
import { withSignedComplaintMedia } from "../services/evidenceStorage.js";
import { isMissingSchemaError, migrationRequiredMessage } from "../utils/supabaseHelpers.js";

const formatStaffMember = (u, workload = null) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  staffRole: u.staff_role || "Mess Worker",
  phone: u.phone || "",
  isActive: u.is_active !== false,
  createdAt: u.created_at,
  updatedAt: u.updated_at,
  ...(workload ? { workload } : {}),
});

const emptyWorkload = () => ({
  totalAssigned: 0,
  accepted: 0,
  inProgress: 0,
  awaitingApproval: 0,
  approved: 0,
  reopened: 0,
});

export const getStaffList = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { data: staffRows, error: staffError } = await supabase
      .from("users")
      .select("id, name, email, role, staff_role, phone, is_active, created_at, updated_at")
      .eq("role", "staff")
      .order("created_at", { ascending: false });

    if (staffError) {
      if (isMissingSchemaError(staffError)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: staffError.message });
    }

    const { data: complaintsRows, error: compError } = await supabase
      .from("complaints")
      .select("id, assigned_staff_id, status")
      .not("assigned_staff_id", "is", null);

    const workloadMap = new Map();
    if (!compError && Array.isArray(complaintsRows)) {
      for (const c of complaintsRows) {
        if (!c.assigned_staff_id) continue;
        const entry = workloadMap.get(c.assigned_staff_id) || emptyWorkload();
        entry.totalAssigned += 1;
        if (c.status === "Accepted") entry.accepted += 1;
        else if (c.status === "In Progress" || c.status === "Under Review") entry.inProgress += 1;
        else if (c.status === "RESOLVED_PENDING_APPROVAL") entry.awaitingApproval += 1;
        else if (c.status === "Resolved") entry.approved += 1;
        else if (c.status === "Reopened") entry.reopened += 1;
        workloadMap.set(c.assigned_staff_id, entry);
      }
    }

    const staff = (staffRows || []).map((u) =>
      formatStaffMember(u, workloadMap.get(u.id) || emptyWorkload())
    );

    return res.status(200).json({
      success: true,
      staff,
    });
  } catch (err) {
    next(err);
  }
};

export const createStaff = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { name, email, password, staffRole = "Mess Worker", phone = "" } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ success: false, message: "Name, email, and password are required." });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters and no more than 72 UTF-8 bytes.",
      });
    }

    if (!STAFF_ROLES.includes(staffRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid staff role. Must be one of: ${STAFF_ROLES.join(", ")}.`,
      });
    }

    const formattedEmail = email.toLowerCase().trim();
    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("email", formattedEmail)
      .maybeSingle();

    if (existingUser) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const { data: created, error } = await supabase
      .from("users")
      .insert([
        {
          id: `usr_${randomUUID()}`,
          name: name.trim(),
          email: formattedEmail,
          password_hash: passwordHash,
          role: "staff",
          staff_role: staffRole,
          phone: typeof phone === "string" ? phone.trim() : "",
          is_active: true,
          room_number: "",
        },
      ])
      .select("id, name, email, role, staff_role, phone, is_active, created_at, updated_at")
      .single();

    if (error) {
      if (isMissingSchemaError(error) || String(error.message || "").includes("users_role_check")) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(201).json({
      success: true,
      message: "Staff account created successfully.",
      staff: formatStaffMember(created, emptyWorkload()),
    });
  } catch (err) {
    next(err);
  }
};

export const updateStaff = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { name, email, staffRole, phone, isActive, password } = req.body;

    const { data: existing, error: fetchError } = await supabase
      .from("users")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return res.status(500).json({ success: false, message: fetchError.message });
    }
    if (!existing || existing.role !== "staff") {
      return res.status(404).json({ success: false, message: "Staff member not found." });
    }

    const updates = { updated_at: new Date().toISOString() };

    if (typeof name === "string") {
      if (!name.trim()) return res.status(400).json({ success: false, message: "Name cannot be empty." });
      updates.name = name.trim();
    }

    if (typeof email === "string") {
      const formattedEmail = email.toLowerCase().trim();
      if (!formattedEmail) return res.status(400).json({ success: false, message: "Email cannot be empty." });
      updates.email = formattedEmail;
    }

    if (staffRole !== undefined) {
      if (!STAFF_ROLES.includes(staffRole)) {
        return res.status(400).json({
          success: false,
          message: `Invalid staff role. Must be one of: ${STAFF_ROLES.join(", ")}.`,
        });
      }
      updates.staff_role = staffRole;
    }

    if (typeof phone === "string") {
      updates.phone = phone.trim();
    }

    if (typeof isActive === "boolean") {
      updates.is_active = isActive;
    }

    if (typeof password === "string" && password.length > 0) {
      if (!isValidPassword(password)) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 12 characters and no more than 72 UTF-8 bytes.",
        });
      }
      const salt = await bcrypt.genSalt(12);
      updates.password_hash = await bcrypt.hash(password, salt);
    }

    const { data: updated, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", id)
      .select("id, name, email, role, staff_role, phone, is_active, created_at, updated_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({ success: false, message: "Another account already uses that email." });
      }
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(200).json({
      success: true,
      message: "Staff details updated.",
      staff: formatStaffMember(updated),
    });
  } catch (err) {
    next(err);
  }
};

export const updateStaffStatus = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive boolean is required." });
    }

    const { data: existing } = await supabase
      .from("users")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (!existing || existing.role !== "staff") {
      return res.status(404).json({ success: false, message: "Staff member not found." });
    }

    const { data: updated, error } = await supabase
      .from("users")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, name, email, role, staff_role, phone, is_active, created_at, updated_at")
      .single();

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(200).json({
      success: true,
      message: isActive ? "Staff member activated." : "Staff member deactivated.",
      staff: formatStaffMember(updated),
    });
  } catch (err) {
    next(err);
  }
};

export const getStaffComplaints = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { data: staffUser } = await supabase
      .from("users")
      .select("id, name, email, role, staff_role, phone, is_active, created_at, updated_at")
      .eq("id", id)
      .eq("role", "staff")
      .maybeSingle();

    if (!staffUser) {
      return res.status(404).json({ success: false, message: "Staff member not found." });
    }

    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .eq("assigned_staff_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    const complaints = await Promise.all(
      (data || []).map((c) =>
        withSignedComplaintMedia({
          id: c.id,
          userId: c.user_id,
          studentName: c.student_name,
          studentEmail: c.student_email,
          roomNumber: c.room_number,
          category: c.category,
          meal: c.meal,
          priority: c.priority,
          status: c.status,
          title: c.title,
          description: c.description,
          adminResponse: c.admin_response,
          isAnonymous: c.is_anonymous,
          createdAt: c.created_at,
          resolvedAt: c.resolved_at,
          evidence: c.evidence || [],
          assignedStaff: c.assigned_staff_id ? { id: staffUser.id, name: staffUser.name, staffRole: staffUser.staff_role } : null,
          acceptedAt: c.accepted_at || null,
          progressUpdates: Array.isArray(c.progress_updates) ? c.progress_updates : [],
          resolutionDescription: c.resolution_description || "",
          resolutionMedia: Array.isArray(c.resolution_media) ? c.resolution_media : [],
          resolutionSubmittedAt: c.resolution_submitted_at || null,
          approvedAt: c.approved_at || null,
          rejectionReason: c.rejection_reason || "",
        })
      )
    );

    return res.status(200).json({
      success: true,
      staff: formatStaffMember(staffUser),
      complaints,
    });
  } catch (err) {
    next(err);
  }
};
