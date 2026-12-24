import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { getJwtSecret, isValidPassword } from "../config/auth.js";
import { STAFF_ROLES, ADMIN_POSITIONS } from "../utils/complaintValidation.js";
import { isCollegeStudentEmail } from "../utils/validateEmail.js";

const formatUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  roomNumber: user.room_number ?? user.roomNumber ?? "",
  staffRole: user.staff_role ?? user.staffRole ?? null,
  phone: user.phone ?? "",
  isActive: user.is_active !== false && user.isActive !== false,
});

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      roomNumber: user.room_number || user.roomNumber || "",
      staffRole: user.staff_role || user.staffRole || null,
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
};

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = "student",
      roomNumber = "",
      staffRole = "",
      position = "",
      phone = "",
    } = req.body;

    const normalizedRole = typeof role === "string" ? role.trim().toLowerCase() : "student";
    if (!["student", "staff", "admin"].includes(normalizedRole)) {
      return res.status(400).json({ success: false, message: "Invalid account role selected." });
    }

    const memberPosition = (typeof position === "string" && position.trim()) || (typeof staffRole === "string" && staffRole.trim()) || "";

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ success: false, message: "Please provide all required fields." });
    }

    if (normalizedRole === "staff" && !STAFF_ROLES.includes(memberPosition)) {
      return res.status(400).json({
        success: false,
        message: `Please select a valid Mess Staff position (${STAFF_ROLES.join(", ")}).`,
      });
    }

    if (normalizedRole === "admin" && !memberPosition) {
      return res.status(400).json({
        success: false,
        message: `Please select your Admin position (e.g. ${ADMIN_POSITIONS[0]}).`,
      });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters and no more than 72 UTF-8 bytes.",
      });
    }

    if (normalizedRole === "student" && !isCollegeStudentEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Students must use the college email format name.yearbranchroll@rtu.ac.in (example: shahanaj.23cse454@rtu.ac.in).",
      });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const formattedEmail = email.toLowerCase().trim();

    const { data: existingUser, error: lookupErr } = await supabase
      .from("users")
      .select("id")
      .eq("email", formattedEmail)
      .maybeSingle();

    if (lookupErr) {
      return res.status(500).json({ success: false, message: lookupErr.message });
    }

    if (existingUser) {
      return res.status(400).json({ success: false, message: "An account with this email already exists." });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const userPayload = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: formattedEmail,
      password_hash: passwordHash,
      role: normalizedRole,
      room_number: normalizedRole === "student" && typeof roomNumber === "string" ? roomNumber.trim() : "",
      staff_role: normalizedRole === "student" ? "" : memberPosition,
      phone: typeof phone === "string" ? phone.trim() : "",
      is_active: true,
      hostel_id: "Block-A",
    };

    const { data: createdUser, error: insertErr } = await supabase
      .from("users")
      .insert([userPayload])
      .select()
      .single();

    if (insertErr) {
      return res.status(500).json({ success: false, message: insertErr.message });
    }

    const token = generateToken(createdUser);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully!",
      token,
      user: formatUser(createdUser),
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password, role: requestedRole, authProvider } = req.body;
    const isGoogleAuth = authProvider === "google";

    if (isGoogleAuth) {
      return res.status(501).json({
        success: false,
        message: "Google sign-in is not configured. Please use an institutional email and password.",
      });
    }

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ success: false, message: "Please enter email and password." });
    }

    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const formattedEmail = email.toLowerCase().trim();
    const requestedRoleValue =
      typeof requestedRole === "string" ? requestedRole.trim().toLowerCase() : "";

    if (requestedRoleValue === "student" && !isCollegeStudentEmail(formattedEmail)) {
      return res.status(403).json({
        success: false,
        message: "Student login requires name.yearbranchroll@rtu.ac.in (example: shahanaj.23cse454@rtu.ac.in).",
      });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", formattedEmail)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    if (user) {
      if (user.is_active === false) {
        return res.status(403).json({
          success: false,
          message: "Your account has been deactivated. Please contact the Mess Admin.",
        });
      }

      let isMatch = false;
      try {
        isMatch = await bcrypt.compare(password, user.password_hash);
      } catch {
        isMatch = false;
      }

      if (isMatch) {
        if (
          typeof requestedRole === "string" &&
          ["student", "staff", "admin"].includes(requestedRole) &&
          user.role !== requestedRole
        ) {
          const correctPortal =
            user.role === "admin" ? "Admin" : user.role === "staff" ? "Mess Staff" : "Student";
          return res.status(403).json({
            success: false,
            message: `This email is registered as a ${correctPortal} account. Please select the "${correctPortal}" tab above to log in.`,
          });
        }

        const token = generateToken(user);
        return res.status(200).json({
          success: true,
          message: "Logged in successfully!",
          token,
          user: formatUser(user),
        });
      }

      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    return res.status(401).json({ success: false, message: "Invalid email or password." });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { name, phone, roomNumber } = req.body;
    const updates = { updated_at: new Date().toISOString() };

    if (typeof name === "string") {
      const trimmed = name.trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: "Name cannot be empty." });
      }
      updates.name = trimmed;
    }

    if (typeof roomNumber === "string") {
      updates.room_number = roomNumber.trim();
    }

    if (typeof phone === "string") {
      updates.phone = phone.trim();
    }

    const { data, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", req.user.id)
      .select("*")
      .single();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: formatUser(data),
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};
