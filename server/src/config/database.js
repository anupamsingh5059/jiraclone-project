const { Sequelize } = require("sequelize");
const { Client } = require("pg");
const mongoose = require('mongoose');

let sequelize;

// Create DB if it doesn't exist
async function ensureDatabase() {
  const dbName = process.env.DB_NAME;

  if (!dbName) {
    throw new Error("DB_NAME environment variable is not set");
  }

  const client = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST || "localhost",
    password: process.env.DB_PASS || process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
  });

  try {
    await client.connect();

    const result = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (result.rowCount === 0) {
      console.log(`📌 Database "${dbName}" does not exist. Creating...`);
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database "${dbName}" created successfully.`);
    } else {
      console.log(`✔ Database "${dbName}" already exists.`);
    }
  } catch (error) {
    console.error("❌ Error ensuring database:", error.message);
    throw error;
  } finally {
    await client.end();
  }
}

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
        logging: process.env.NODE_ENV === "development" ? console.log : false,
      }
    );

    await sequelize.authenticate();
    console.log("🚀 PostgreSQL Connected via Sequelize");

    return sequelize;
  } catch (error) {
    console.error("❌ PostgreSQL connection error:", error);
    throw error;
  }
}

// mongodb setup 
async function connectMongoDB() {

  try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

// Handle connection events
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

process.on('SIGINT', async () => {
  if (sequelize) {
    await sequelize.close();
    console.log("PostgreSQL connection closed through app termination");
  }
  await mongoose.connection.close();
  console.log('MongoDB connection closed through app termination');
  process.exit(0);
});


module.exports = { connectPostgres, sequelize, connectMongoDB };
