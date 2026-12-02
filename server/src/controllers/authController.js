import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const generateToken = (user) => {
  const secret = process.env.JWT_SECRET || "messmate_default_secure_secret_2026_key";
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      roomNumber: user.room_number || user.roomNumber || "",
    },
    secret,
    { expiresIn: "7d" }
  );
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = "student", roomNumber = "" } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide all required fields." });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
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
      role: role === "admin" ? "admin" : "student",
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
    const { email, password, role, name, authProvider } = req.body;
    const isGoogleAuth = authProvider === "google";

    if (!email || (!password && !isGoogleAuth)) {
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
      if (isGoogleAuth) {
        const token = generateToken(user);
        return res.status(200).json({
          success: true,
          message: "Signed in with Google successfully!",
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

      let isMatch = false;
      try {
        isMatch = await bcrypt.compare(password, user.password_hash);
      } catch {
        isMatch = false;
      }

      // Allow seeded demo password 'password123' for demo accounts
      const isSeededDemo =
        (user.id === "user-student-1" || user.id === "user-admin-1") && password === "password123";

      if (isMatch || isSeededDemo) {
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

    if (isGoogleAuth) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(`google_${Date.now()}_${Math.random()}`, salt);
      const userPayload = {
        id: `usr_${Date.now()}`,
        name: (name && name.trim()) || formattedEmail.split("@")[0] || "Student",
        email: formattedEmail,
        password_hash: passwordHash,
        role: role === "admin" ? "admin" : "student",
        room_number: "",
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
      return res.status(200).json({
        success: true,
        message: "Google account registered and logged in!",
        token,
        user: {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
          roomNumber: createdUser.room_number,
        },
      });
    }

    return res.status(401).json({
      success: false,
      message: "No account found with this email. Please register first.",
    });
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
