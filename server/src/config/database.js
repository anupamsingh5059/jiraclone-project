const { Sequelize } = require("sequelize");
const { Client } = require("pg");
const mongoose = require("mongoose");

let sequelize = null;

/**
 * Ensure PostgreSQL database exists
 */
async function ensureDatabase() {
  const {
    DB_NAME,
    DB_USER,
    DB_HOST = "localhost",
    DB_PORT = 5432,
    DB_PASS,
    DB_PASSWORD,
  } = process.env;

  if (!DB_NAME) {
    throw new Error("DB_NAME environment variable is not set");
  }

  const client = new Client({
    user: DB_USER,
    host: DB_HOST,
    password: DB_PASS || DB_PASSWORD,
    port: DB_PORT,
  });

  try {
    await client.connect();

    const { rowCount } = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [DB_NAME]
    );

    if (rowCount === 0) {
      console.log(`📌 Database "${DB_NAME}" not found. Creating...`);
      await client.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`✅ Database "${DB_NAME}" created`);
    } else {
      console.log(`✔ Database "${DB_NAME}" already exists`);
    }
  } catch (err) {
    console.error("❌ Database check/create failed:", err.message);
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Connect PostgreSQL using Sequelize
 */
async function connectPostgres() {
  if (sequelize) return sequelize;

  await ensureDatabase();

  try {
    sequelize = new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASS || process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 5432,
        dialect: "postgres",
        logging:
          process.env.NODE_ENV === "development" ? console.log : false,
      }
    );

    await sequelize.authenticate();
    console.log("🚀 PostgreSQL connected (Sequelize)");

    return sequelize;
  } catch (err) {
    console.error("❌ PostgreSQL connection failed:", err.message);
    throw err;
  }
}

/**
 * Safe getter for sequelize instance
 */
function getSequelize() {
  if (!sequelize) {
    throw new Error("Sequelize not initialized. Call connectPostgres() first.");
  }
  return sequelize;
}

/**
 * Connect MongoDB
 */
async function connectMongoDB() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MongoDB URI is not set");
  }

  try {
    await mongoose.connect(uri);
    console.log("🍃 MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    throw err;
  }
}

/**
 * Graceful shutdown
 */
process.on("SIGINT", async () => {
  try {
    if (sequelize) {
      await sequelize.close();
      console.log("PostgreSQL connection closed");
    }

    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log("MongoDB connection closed");
    }
  } finally {
    process.exit(0);
  }
});

module.exports = {
  connectPostgres,
  getSequelize,
  connectMongoDB,
};

