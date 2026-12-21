import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { getJwtSecret, isValidPassword } from "../config/auth.js";

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      roomNumber: user.room_number || user.roomNumber || "",
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, roomNumber = "" } = req.body;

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

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters and no more than 72 UTF-8 bytes.",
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

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const userPayload = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: formattedEmail,
      password_hash: passwordHash,
      role: "student",
      room_number: roomNumber,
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
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        role: createdUser.role,
        roomNumber: createdUser.room_number,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password, authProvider } = req.body;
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

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", formattedEmail)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    if (user) {
      let isMatch = false;
      try {
        isMatch = await bcrypt.compare(password, user.password_hash);
      } catch {
        isMatch = false;
      }

      if (isMatch) {
        const token = generateToken(user);
        return res.status(200).json({
          success: true,
          message: "Logged in successfully!",
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            roomNumber: user.room_number,
          },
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

export const logout = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};
