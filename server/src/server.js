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
const path = require("node:path");
const fs = require("node:fs");

// Validate environment variables before starting
validateEnv();

const app = express();

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }, // Allow uploads to be accessed
  contentSecurityPolicy: false, // Disable CSP for now (can be configured later)
}));

// Compression middleware
app.use(compression());

// Request logging
if (process.env.NODE_ENV === "production") {
  app.use(morgan("combined"));
} else {
  app.use(morgan("dev"));
}

// CORS configuration - Fixed: Only allow whitelisted origins
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      "http://localhost:3001",
      "http://localhost:3000",
      process.env.FRONTEND_URL,
    ].filter(Boolean); // Remove undefined values
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// Apply rate limiting to all API routes
app.use("/api", apiLimiter);

// Multer memory storage (BUFFER)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

// Serve uploaded files publicly
app.use("/uploads", express.static("uploads"));

app.use(cookieParser());

// Body parser with size limits
app.use((req, res, next) => {
  // Skip body parsing for multipart/form-data (multer will handle it)
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.json({ limit: "10mb" })(req, res, next);
});

app.use((req, res, next) => {
  // Skip body parsing for multipart/form-data (multer will handle it)
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.urlencoded({ extended: true, limit: "10mb" })(req, res, next);
});

app.use(passport.initialize());

app.get("/health", async (req, res) => {
  try {
    const { sequelize } = require("./config/database.js");
    const mongoose = require("mongoose");
    
    await sequelize.authenticate();
    const postgresStatus = "connected";
    
    const mongoStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    
    res.status(200).json({
      status: "ok",
      message: "Server is running",
      database: {
        postgres: postgresStatus,
        mongodb: mongoStatus
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: "error",
      message: "Server is running but database connections failed",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
});


async function startServer() {
try {
  const sequelize = await connectPostgres();
  initModels(sequelize);
    
    // Sync database tables (create if they don't exist, alter to add missing columns)
    // Only force sync in development, never in production
    const forceSync = process.env.NODE_ENV === "development" && process.env.FORCE_SYNC === "true";
    const alterSync = process.env.NODE_ENV !== "production"; // Allow alter in non-production
    await syncDatabase(forceSync, alterSync);
    console.log("✅ Database tables synced");

  require("./config/passport.js");
  await connectMongoDB();

  const authRoutes = require("./routes/authRoutes.js");
  const userRoutes = require("./routes/userRoutes.js");
  const projectRoutes = require("./routes/projectRoutes.js");
  const taskRoutes = require("./routes/taskRoutes.js");
  const commentRoutes = require("./routes/commentRoutes.js");

  app.use("/api", authRoutes);
  app.use("/api", userRoutes);
  app.use("/api", projectRoutes);
  app.use("/api", taskRoutes);
  app.use("/api", commentRoutes);
  // Unified upload endpoint for both CKEditor images and task attachments
  // Supports both single file (CKEditor) and multiple files (task attachments)
  // Public route - no authentication required
  app.post(
    "/api/upload",
    upload.array("upload", 10),
    async (req, res) => {
      try {
        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        // If single file, validate it's an image (for CKEditor)
        if (req.files.length === 1) {
          const allowedMimeTypes = [
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/gif",
            "image/webp",
            "image/svg+xml"
          ];

          if (!allowedMimeTypes.includes(req.files[0].mimetype)) {
            return res.status(400).json({ 
              error: "Invalid file type. Only images are allowed." 
            });
          }
        }

        if (!fs.existsSync("uploads")) {
          fs.mkdirSync("uploads");
        }

        const urls = req.files.map((file) => {
          const ext = path.extname(file.originalname);
          const fileName = `${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}${ext}`;

          fs.writeFileSync(
            path.join("uploads", fileName),
            file.buffer
          );

          return `${req.protocol}://${req.get("host")}/uploads/${fileName}`;
        });

        if (urls.length === 1) {
          return res.json({ url: urls[0] });
        }

        return res.json({ urls });
      } catch (err) {
        console.error("Upload error:", err);
        return res.status(500).json({ error: "Upload failed" });
      }
    }
  );
  

  app.use((err, req, res, _next) => {
    // Log error with request details
    console.error("Error:", {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });
    
    // Standardized error response format
    const statusCode = err.status || err.statusCode || 500;
    const response = {
      success: false,
      message: err.message || "Internal server error",
    };
    
    // Only include stack trace in development
    if (process.env.NODE_ENV === "development") {
      response.stack = err.stack;
      response.error = err;
    }
    
    res.status(statusCode).json(response);
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Failed to start server:", error);
  process.exit(1);
}
}

/* eslint-disable-next-line */
startServer();
