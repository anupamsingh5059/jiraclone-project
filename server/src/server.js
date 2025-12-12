require("dotenv/config");
const express = require("express");
const cors = require("cors");
const passport = require("passport");
const { connectPostgres, connectMongoDB } = require("./config/database.js");
const { initModels } = require("./models/index.js");

const app = express();

// CORS configuration - MUST be before all other middleware
const corsOptions = {
  origin: process.env.FRONTEND_URL || "http://localhost:3001",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
  exposedHeaders: ["Content-Type"],
  optionsSuccessStatus: 200,
  preflightContinue: false,
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Handle preflight requests explicitly
app.options("*", cors(corsOptions));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Passport initialization
app.use(passport.initialize());

// Health check endpoint (before database connection)
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Server is running" });
});

  try {
    const sequelize = await connectPostgres();
    initModels(sequelize);    
    require("./config/passport.js");
    await connectMongoDB();
    // Load routes AFTER models are initialized (authController needs User/Role)
    const authRoutes = require("./routes/authRoutes.js");
    const userRoutes = require("./routes/userRoutes.js");
    app.use("/api", authRoutes);
    app.use("/api", userRoutes);
    
    app.use((err, req, res, _next) => {
      console.error("Error:", err);
      res.status(err.status || 500).json({
        error: err.message || "Internal server error",
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
      });
    });
    
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log("Server running on port", `http://localhost:${PORT}`);
      console.log("CORS enabled for:", corsOptions.origin);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }


