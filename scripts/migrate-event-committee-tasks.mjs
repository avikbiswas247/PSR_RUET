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
const migrationPath = path.join(root, "migrations", "0026_event_committee_tasks.sql");
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const prerequisites = await client.query(
      "SELECT to_regclass('committee_tickets') IS NOT NULL AS has_tickets, to_regclass('events') IS NOT NULL AS has_events",
    );
    const { has_tickets: hasTickets, has_events: hasEvents } = prerequisites.rows[0] ?? {};
    if (!hasTickets || !hasEvents) {
      throw new Error("The configured database is missing committee_tickets or events required by migration 0026.");
    }

    await client.query(await readFile(migrationPath, "utf8"));
    const verification = await client.query(
      `SELECT COUNT(*) = 2 AS columns_exist
       FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'committee_tickets'
         AND column_name IN ('event_id', 'completed_at')`,
    );
    if (!verification.rows[0]?.columns_exist) {
      throw new Error("Migration 0026 completed without creating its ticket columns.");
    }
    console.log("Applied and verified migration 0026_event_committee_tasks.sql.");
  } finally {
    client.release();
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`Event committee task migration failed${code}.`, error instanceof Error ? error.message : "Check database connectivity and permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
