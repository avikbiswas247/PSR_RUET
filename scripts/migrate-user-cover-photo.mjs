import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("DATABASE_URL is not configured. Add it to .env.local or the process environment.");
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationPath = path.join(root, "migrations", "0024_user_cover_photos.sql");
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const prerequisite = await client.query("SELECT to_regclass('users') IS NOT NULL AS has_users");
    if (!prerequisite.rows[0]?.has_users) throw new Error("The configured database is missing the users table.");
    await client.query(await readFile(migrationPath, "utf8"));
    const verification = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'users'
           AND column_name = 'cover_photo_url'
       ) AS has_cover_photo_url`,
    );
    if (!verification.rows[0]?.has_cover_photo_url) throw new Error("The cover photo column was not created.");
    console.log("Applied and verified migration 0024_user_cover_photos.sql.");
  } finally {
    client.release();
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`User cover photo migration failed${code}.`, error instanceof Error ? error.message : "Check database connectivity and permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
