
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { database } from "../../config/database.js"

const MIGRATIONS_DIRECTORY = path.join(
  process.cwd(),
  "src",
  "infrastructure",
  "database",
  "migrations"
);

export async function runMigrations(): Promise<void> {
  const client = await database.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        executed_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const migrationFiles = (await readdir(MIGRATIONS_DIRECTORY))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of migrationFiles) {
      const result = await client.query(
        `SELECT 1 FROM schema_migrations WHERE migration_name = $1`,
        [file]
      );

      if (result.rowCount && result.rowCount > 0) {
        console.log(`Already executed: ${file}`);
        continue;
      }

      const migrationSql = await readFile(
        path.join(MIGRATIONS_DIRECTORY, file),
        "utf8"
      );

      await client.query("BEGIN");

      try {
        await client.query(migrationSql);

        await client.query(
          `INSERT INTO schema_migrations (migration_name) VALUES ($1)`,
          [file]
        );

        await client.query("COMMIT");

        console.log(`Migration completed: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log("Database migrations completed.");
  } finally {
    client.release();
  }
}

runMigrations().catch((error: unknown) => {
  console.error("Database migration failed:", error);
  process.exitCode = 1;
});