import "./config/env.js";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import connectDb from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import courseRouter from "./routes/course.route.js";
import moduleRouter from "./routes/module.route.js";
import lessonRouter from "./routes/lesson.route.js";
import enrollmentRouter from "./routes/enrollment.route.js";
import progressRouter from "./routes/progress.route.js";
import assignmentRouter from "./routes/assignment.route.js";
import quizRouter from "./routes/quiz.route.js";
import notificationRouter from "./routes/notification.route.js";

const app = express();
const PORT = process.env.PORT || 3000;

await connectDb();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

// Fail fast if MongoDB is disconnected instead of hanging on buffered queries
app.use("/api", (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: "Database is disconnected. Please check Mongo_URL in backend/.env and ensure MongoDB is reachable.",
    });
  }
  next();
});

// API Routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/course", courseRouter);
app.use("/api/module", moduleRouter);
app.use("/api/lesson", lessonRouter);
app.use("/api/enrollment", enrollmentRouter);
app.use("/api/progress", progressRouter);
app.use("/api/assignment", assignmentRouter);
app.use("/api/quiz", quizRouter);
app.use("/api/notification", notificationRouter);

// API 404 handler
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Serve built React + Bootstrap frontend from ../frontend/dist
const frontendDir = path.join(__dirname, "..", "frontend", "dist");
app.use(express.static(frontendDir));

// SPA fallback for frontend routes (Express 5 compatible)
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    return res.sendFile(path.join(frontendDir, "index.html"));
  }
  next();
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

app.listen(PORT, () => {
  console.log(`LearnHub LMS server running on http://localhost:${PORT}`);
});
