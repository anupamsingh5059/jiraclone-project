require("dotenv/config");
const express = require("express");
const cors = require("cors");
const passport = require("passport");
const cookieParser = require("cookie-parser");
const { connectPostgres, connectMongoDB } = require("./config/database.js");
const { initModels, syncDatabase } = require("./models/index.js");

const app = express();

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      "http://localhost:3001",
      "http://localhost:3000",
    ];
    
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production") {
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

// Serve uploaded files statically - MUST be before authentication middleware
// This makes uploads publicly accessible without authentication
const path = require("node:path");
const uploadsPath = path.join(__dirname, "../uploads");

// Public route for uploads - no authentication required
app.use("/uploads", (req, res, next) => {
  // Set CORS headers for uploads
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  next();
}, express.static(uploadsPath));

/* =======================
   COOKIE PARSER
======================= */
app.use(cookieParser());

app.use((req, res, next) => {
  // Skip body parsing for multipart/form-data (multer will handle it)
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.json()(req, res, next);
});

app.use((req, res, next) => {
  // Skip body parsing for multipart/form-data (multer will handle it)
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    return next();
  }
  express.urlencoded({ extended: true })(req, res, next);
});

/* =======================
   PASSPORT
======================= */
app.use(passport.initialize());

/* =======================
   HEALTH CHECK
======================= */
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Server is running" });
});

/* =======================
   SERVER START
======================= */
async function startServer() {
try {
  const sequelize = await connectPostgres();
  initModels(sequelize);
    
    // Sync database tables (create if they don't exist, alter to add missing columns)
    await syncDatabase(false, true);
    console.log("✅ Database tables synced");

  require("./config/passport.js");
  await connectMongoDB();

  const authRoutes = require("./routes/authRoutes.js");
  const userRoutes = require("./routes/userRoutes.js");
  const projectRoutes = require("./routes/projectRoutes.js");
  const taskRoutes = require("./routes/taskRoutes.js");
  const commentRoutes = require("./routes/commentRoutes.js");
  const uploadRoutes = require("./routes/uploadRoutes.js");

  // Editor upload routes (for CKEditor)
  app.use("/uploads", uploadRoutes);

  app.use("/api", authRoutes);
  app.use("/api", userRoutes);
  app.use("/api", projectRoutes);
  app.use("/api", taskRoutes);
  app.use("/api", commentRoutes);

  /* =======================
     ERROR HANDLER (LAST)
  ======================= */
  app.use((err, req, res, _next) => {
    console.error("Error:", err);
    res.status(err.status || 500).json({
      error: err.message || "Internal server error",
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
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
