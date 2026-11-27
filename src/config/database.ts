
import { Pool } from "pg";
import { env } from "./env.js";

// Create a PostgreSQL connection pool
export const database = new Pool({
  host: env.DATABASE_HOST,
  port: env.DATABASE_PORT,
  database: env.DATABASE_NAME,
  user: env.DATABASE_USER,
  password: env.DATABASE_PASSWORD,
  ssl: env.DATABASE_SSL,

  // Connection pool settings
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

// Handle unexpected connection pool errors
database.on("error", (error) => {
  console.error("Unexpected PostgreSQL connection error:", error);
});

// Verify database connectivity
export async function checkDatabaseConnection(): Promise<void> {
  const client = await database.connect();

  try {
    await client.query("SELECT 1");
    console.log("PostgreSQL connection established successfully.");
  } finally {
    client.release();
  }
}
