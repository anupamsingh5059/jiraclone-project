const { Sequelize } = require("sequelize");
const { Client } = require("pg");

let sequelize;

// Create DB if it doesn't exist
async function ensureDatabase() {
  const dbName = process.env.DB_NAME;

  const client = new Client({
    user: process.env.POSTGRES_USER || process.env.DB_USER,
    host: process.env.POSTGRES_HOST || process.env.DB_HOST || "localhost",
    password: process.env.POSTGRES_PASSWORD || process.env.DB_PASSWORD,
    port: process.env.POSTGRES_PORT || process.env.DB_PORT || 5432,
  });

  await client.connect();

  const result = await client.query(
    `SELECT 1 FROM pg_database WHERE datname = '${dbName}'`
  );

  if (result.rowCount === 0) {
    console.log(`📌 Database "${dbName}" does not exist. Creating...`);
    await client.query(`CREATE DATABASE "${dbName}"`);
    console.log(`✅ Database "${dbName}" created successfully.`);
  } else {
    console.log(`✔ Database "${dbName}" already exists.`);
  }

  await client.end();
}

async function connectPostgres() {
  if (sequelize) return sequelize;

  await ensureDatabase();

  try {
    sequelize = new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 5432,
        dialect: "postgres",
        dialectModule: require("pg"),
        logging: process.env.NODE_ENV === "development" ? console.log : false,
        pool: {
          max: 5,
          min: 0,
          acquire: 30000,
          idle: 10000,
        },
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

process.on("SIGINT", async () => {
  if (sequelize) {
    await sequelize.close();
    console.log("PostgreSQL connection closed through app termination");
  }
  process.exit(0);
});

module.exports = { connectPostgres, sequelize };
