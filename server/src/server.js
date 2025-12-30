require("dotenv/config");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const passport = require("passport");
const cookieParser = require("cookie-parser");
const { validateEnv } = require("./config/env.js");
const { connectPostgres, connectMongoDB } = require("./config/database.js");
const { initModels, syncDatabase } = require("./models/index.js");
const { apiLimiter } = require("./middleware/rateLimiter.js");
const multer = require("multer");
const { processUploadedFiles, getProjectKey } = require("./utils/uploadUtils.js");
const http = require("http");
const { startEmailWorker } = require("./worker/emailWorker.js");

// Validate environment variables first
validateEnv();

const app = express();

// ── Security & performance middleware ──
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false, 
  })
);

app.use(compression());

// Logging
if (process.env.NODE_ENV === "production") {
  app.use(morgan("combined"));
} else {
  app.use(morgan("dev"));
}

// ── CORS ──
const allowedOrigins = [
  process.env.SERVER_URL,
  process.env.FRONTEND_URL,
].filter(Boolean);

// Log CORS configuration on startup
console.log("[CORS] Allowed origins:", allowedOrigins);
console.log("[CORS] FRONTEND_URL:", process.env.FRONTEND_URL);
console.log("[CORS] SERVER_URL:", process.env.SERVER_URL);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }
    
    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // In development, be more permissive and log warnings
    if (process.env.NODE_ENV === "development") {
      console.warn(`[CORS] Blocked origin: ${origin}`);
      console.warn(`[CORS] Allowed origins: ${allowedOrigins.join(", ")}`);
      // Allow localhost variations in development
      if (origin.includes("localhost") || origin.includes("127.0.0.1")) {
        console.warn(`[CORS] Allowing localhost origin in development: ${origin}`);
        return callback(null, true);
      }
    }
    
    callback(new Error(`Not allowed by CORS. Origin: ${origin} not in allowed list: ${allowedOrigins.join(", ")}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "x-session-id"],
  exposedHeaders: ["Content-Range"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// Rate limiting on API routes (notification routes excluded - they have their own limiter)
app.use("/api", (req, res, next) => {
  const path = req.path || req.url || '';
  const originalUrl = req.originalUrl || '';
  
  if (path.includes('/notifications') || originalUrl.includes('/notifications')) {
    return next();
  }
  return apiLimiter(req, res, next);
});

// ── File upload handling ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Publicly serve uploaded files
app.use("/uploads", express.static("uploads"));

// Cookie & body parsers
app.use(cookieParser());

// Handle JSON & urlencoded — skip for multipart
app.use((req, res, next) => {
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.json({ limit: "10mb" })(req, res, next);
});

app.use((req, res, next) => {
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.urlencoded({ extended: true, limit: "10mb" })(req, res, next);
});

app.use(passport.initialize());

// ── Health check ──
app.get("/health", async (req, res) => {
  try {
    const { sequelize } = require("./config/database.js");
    const mongoose = require("mongoose");

    await sequelize.authenticate();
    const postgresStatus = "connected";

    const mongoStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";

    res.status(200).json({
      status: "ok",
      message: "Server is healthy",
      database: { postgres: postgresStatus, mongodb: mongoStatus },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: "error",
      message: "Database connection issue",
      ...(process.env.NODE_ENV === "development" && { error: error.message }),
    });
  }
});

// ── Main startup ──
async function startServer() {
  try {
    const sequelize = await connectPostgres();
    initModels(sequelize);

    // Database sync strategy
    const isDev = process.env.NODE_ENV === "development";
    const force = isDev && process.env.FORCE_SYNC === "true";
    const alter = isDev; // safer than force in most cases

    await syncDatabase(force, alter);
    console.log("Database tables ready");

    require("./config/passport.js");
    await connectMongoDB();
    await startEmailWorker();

    // Routes
    app.use("/api", require("./routes/authRoutes.js"));
    app.use("/api", require("./routes/userRoutes.js"));
    app.use("/api", require("./routes/projectRoutes.js"));
    app.use("/api", require("./routes/taskRoutes.js"));
    app.use("/api", require("./routes/commentRoutes.js"));
    app.use("/api", require("./routes/teamRoutes.js"));
    app.use("/api", require("./routes/notificationRoutes.js"));

    // ── File upload endpoint ──
    app.post("/api/upload", upload.array("upload", 10), async (req, res) => {
      try {
        if (!req.files?.length) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const projectId = req.body?.projectId;
        const projectKey = await getProjectKey(projectId);

        const processed = await processUploadedFiles(req.files, {
          req,
          projectKey,
          validateImagesOnly: req.files.length === 1,
        });

        if (processed.length === 1) {
          return res.json({ url: processed[0].url });
        }

        return res.json({ urls: processed.map((f) => f.url) });
      } catch (err) {
        console.error("Upload failed:", err);
        res.status(500).json({ error: err.message || "Upload processing failed" });
      }
    });

    // ── Global error handler ──
    app.use((err, req, res) => {
      console.error("Server error:", {
        message: err.message,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        stack: err.stack,
      });

      const status = err.status || err.statusCode || 500;
      const response = {
        success: false,
        message: err.message || "Internal server error",
      };

      if (process.env.NODE_ENV === "development") {
        response.error = err.message;
        response.stack = err.stack;
      }

      res.status(status).json(response);
    });

    // ── Start HTTP server ──
    const server = http.createServer(app);
    const PORT = process.env.PORT || 3000;

    server.listen(PORT, () => {
      console.log(`Server listening on ${process.env.SERVER_URL}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`${signal} received — shutting down...`);
      const { stopEmailWorker } = require("./worker/emailWorker.js");
      const { closeQueue } = require("./queue/emailQueue.js");
      await stopEmailWorker().catch(console.error);
      await closeQueue().catch(console.error);
      server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    console.error("Server startup failed:", err);
    process.exit(1);
  }
}

startServer();