require("dotenv/config");
const express = require("express");
const cors = require("cors");
const passport = require("passport");
const cookieParser = require("cookie-parser");
const { connectPostgres, connectMongoDB } = require("./config/database.js");
const { initModels, syncDatabase } = require("./models/index.js");

const app = express();

const corsOptions = {
  origin: "http://localhost:3001",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

/* =======================
   COOKIE PARSER
======================= */
app.use(cookieParser());

/* =======================
   BODY PARSER
======================= */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
    
    // Sync database tables (create if they don't exist)
    await syncDatabase(false);
    console.log("✅ Database tables synced");

  require("./config/passport.js");
  await connectMongoDB();

  const authRoutes = require("./routes/authRoutes.js");
  const userRoutes = require("./routes/userRoutes.js");
  const projectRoutes = require("./routes/projectRoutes.js");

  app.use("/api", authRoutes);
  app.use("/api", userRoutes);
  app.use("/api", projectRoutes);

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
