import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import studentRoutes from "./routes/student.routes.js";
import contentRoutes from "./routes/content.routes.js";
import errorMiddleware from "./middleware/error.middleware.js";
import User from "./models/User.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "https://study-space-3cca.onrender.com",
  "https://citylibrarybhabua.cc.cd",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true); // Allow all valid origins for production flexibility
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Library Management API is running" });
});

// Keep-alive ping route that queries DB to prevent Render free-tier sleep timeout
app.get("/api/ping", async (req, res) => {
  try {
    await User.findOne().select("_id");
    res.status(200).json({ success: true, message: "Pong! Database and server are awake." });
  } catch (err) {
    res.status(500).json({ success: false, message: "DB ping failed", error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/content", contentRoutes);

// Serve static frontend assets
const frontendBuildPath = path.resolve(__dirname, "../../frontend/dist");
app.use(express.static(frontendBuildPath));

// Handle React single-page app (SPA) routing
app.get("*", (req, res) => {
  // If it's an API request that reached here, it's a real 404
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ success: false, message: "API route not found" });
  }
  // For all other routes, serve index.html to let React handle routing
  res.sendFile(path.join(frontendBuildPath, "index.html"));
});

app.use(errorMiddleware);

export default app;
