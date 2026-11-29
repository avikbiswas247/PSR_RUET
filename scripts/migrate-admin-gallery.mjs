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
const migrationPath = path.join(root, "migrations", "0021_admin_gallery_photos.sql");
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const prerequisites = await client.query(
      "SELECT to_regclass('media_assets') IS NOT NULL AS has_media_assets, to_regclass('users') IS NOT NULL AS has_users",
    );
    const { has_media_assets: hasMediaAssets, has_users: hasUsers } = prerequisites.rows[0] ?? {};
    if (!hasMediaAssets || !hasUsers) {
      throw new Error("The configured database is missing the media_assets or users table required by gallery migration 0021.");
    }

    await client.query(await readFile(migrationPath, "utf8"));
    const verification = await client.query(
      "SELECT to_regclass('admin_gallery_photos') IS NOT NULL AS gallery_table_exists",
    );
    if (!verification.rows[0]?.gallery_table_exists) {
      throw new Error("Gallery migration completed without creating admin_gallery_photos.");
    }
    console.log("Applied and verified migration 0021_admin_gallery_photos.sql.");
  } finally {
    client.release();
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`Admin gallery migration failed${code}.`, error instanceof Error ? error.message : "Check database connectivity and permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
