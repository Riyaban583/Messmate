import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/auth.js";

export const protect = (req, res, next) => {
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
    req.user = decoded;
    next();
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
