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
const migrationPath = path.join(root, "migrations", "0023_community_social_interactions.sql");
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const prerequisites = await client.query(
      `SELECT to_regclass('users') IS NOT NULL AS has_users,
              to_regclass('photos') IS NOT NULL AS has_photos,
              to_regclass('photographer_profiles') IS NOT NULL AS has_photographer_profiles,
              to_regclass('photographer_follows') IS NOT NULL AS has_photographer_follows`,
    );
    const schema = prerequisites.rows[0];
    if (!schema?.has_users || !schema?.has_photos || !schema?.has_photographer_profiles || !schema?.has_photographer_follows) {
      throw new Error("The configured database is missing users, photos, photographer_profiles, or photographer_follows.");
    }

    await client.query(await readFile(migrationPath, "utf8"));

    const verification = await client.query(
      `SELECT table_name, COUNT(*)::int AS column_count
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND ((table_name = 'user_follows' AND column_name IN ('follower_id', 'followed_user_id', 'created_at'))
           OR (table_name = 'photo_likes' AND column_name IN ('photo_id', 'user_id', 'created_at')))
       GROUP BY table_name`,
    );
    const tables = new Map(verification.rows.map((row) => [row.table_name, row.column_count]));
    if (tables.get("user_follows") !== 3 || tables.get("photo_likes") !== 3) {
      throw new Error("The community social tables were not created with all required columns.");
    }
    console.log("Applied and verified migration 0023_community_social_interactions.sql.");
  } finally {
    client.release();
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`Community social migration failed${code}.`, error instanceof Error ? error.message : "Check database connectivity and permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
