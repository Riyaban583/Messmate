import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import authRoutes from "./routes/authRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import complaintRoutes from "./routes/complaintRoutes.js";
import suggestionRoutes from "./routes/suggestionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import adminStaffRoutes from "./routes/adminStaffRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";
import { apiLimiter } from "./middleware/rateLimiter.js";

dotenv.config();

const app = express();

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false, // disabled for smooth local dev with vite
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration
const envOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const defaultAllowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://client-one-pi-80.vercel.app",
];

const allowedOrigins = new Set([...defaultAllowedOrigins, ...envOrigins]);

const isLocalhostOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || isLocalhostOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Rate limit general API endpoints
app.use("/api", apiLimiter);

// Health check endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MessMate API",
    health: "/api/health",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "MessMate API is healthy and operational", timestamp: new Date().toISOString() });
});

// Route mounts
app.use("/api/auth", authRoutes);
// Backward-compatible mount for clients configured with the server origin
// instead of the /api base path.
app.use("/auth", authRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/suggestions", suggestionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/admin/feedback", feedbackRoutes);
app.use("/api/admin/complaints", complaintRoutes);
app.use("/api/admin/suggestions", suggestionRoutes);
app.use("/api/admin/staff", adminStaffRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler
app.use(errorHandler);

export default app;
