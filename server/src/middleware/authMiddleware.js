import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/auth.js";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { isMissingSchemaError } from "../utils/supabaseHelpers.js";

export const protect = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please log in.",
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());

    if (isSupabaseConfigured() && supabase && decoded?.id) {
      const { data: dbUser, error } = await supabase
        .from("users")
        .select("id, name, email, role, room_number, staff_role, phone, is_active")
        .eq("id", decoded.id)
        .maybeSingle();

      if (!error && dbUser) {
        if (dbUser.is_active === false) {
          return res.status(403).json({
            success: false,
            message: "Your account has been deactivated. Please contact the Mess Admin.",
          });
        }
        req.user = {
          id: dbUser.id,
          email: dbUser.email,
          role: dbUser.role,
          name: dbUser.name,
          roomNumber: dbUser.room_number || "",
          staffRole: dbUser.staff_role || null,
          phone: dbUser.phone || "",
          isActive: dbUser.is_active !== false,
        };
        return next();
      }

      if (error && !isMissingSchemaError(error)) {
        return res.status(500).json({ success: false, message: "Authentication lookup failed." });
      }
    }

    req.user = decoded;
    return next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Your session has expired. Please log in again."
        : "Invalid authentication token. Please log in again.";
    return res.status(401).json({
      success: false,
      message,
    });
  }
};
