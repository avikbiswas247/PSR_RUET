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
const migrationPath = path.join(root, "migrations", "0022_alumni_workspace_profile.sql");
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const prerequisite = await client.query("SELECT to_regclass('alumni_profiles') IS NOT NULL AS has_alumni_profiles");
    if (!prerequisite.rows[0]?.has_alumni_profiles) throw new Error("The configured database is missing alumni_profiles. Apply migration 0019 first.");
    await client.query(await readFile(migrationPath, "utf8"));
    const verification = await client.query(
      `SELECT COUNT(*)::int AS column_count
       FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'alumni_profiles'
         AND column_name IN ('batch', 'workplace', 'former_committee_role', 'committee_year')`,
    );
    if (verification.rows[0]?.column_count !== 4) throw new Error("Alumni profile migration did not create all four profile fields.");
    console.log("Applied and verified migration 0022_alumni_workspace_profile.sql.");
  } finally {
    client.release();
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`Alumni profile migration failed${code}.`, error instanceof Error ? error.message : "Check database connectivity and permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
