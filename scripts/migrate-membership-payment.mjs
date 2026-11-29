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
const migration = "0025_membership_payment_fields.sql";
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const sql = await readFile(path.join(root, "migrations", migration), "utf8");
  await pool.query(sql);
  console.log(`Applied ${migration}`);
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(`Membership payment migration failed${code}. Check database connectivity and permissions.`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
