require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectMongoDB = require("./config/database/mongodb.js");
const { connectPostgres } = require("./config/database/sequelize.js");
const routes = require("./routes/index.js");
const app = express();
app.use(cors());
app.use(express.json());

async function startServer() {
  try {
    connectPostgres();
    connectMongoDB()    
    app.use("/api", routes);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
  app.listen(process.env.PORT || 5000, () => {
    console.log("Server running on port", process.env.PORT || 5000)
  });
}

startServer();
