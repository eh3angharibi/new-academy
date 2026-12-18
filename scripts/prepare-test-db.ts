/**
 * Creates the database named in DATABASE_URL_TEST (or the URL given as argv[2]) if it does
 * not exist and applies all migrations to it. Used by integration tests and E2E.
 */
import "dotenv/config";
import { execSync } from "node:child_process";
import { Client } from "pg";
import { testDatabaseUrl } from "../lib/test-database";

export async function ensureDatabase(url: string) {
  const target = new URL(url);
  const dbName = decodeURIComponent(target.pathname.slice(1));
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error(`Unsafe database name: ${dbName}`);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  admin.search = "";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (!rowCount) await client.query(`CREATE DATABASE "${dbName}"`);
  } finally {
    await client.end();
  }
}

export function migrate(url: string) {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: url },
  });
}

async function main() {
  const url = testDatabaseUrl(process.argv[2] ?? process.env.DATABASE_URL_TEST, "test");
  await ensureDatabase(url);
  migrate(url);
}

if (process.argv[1]?.includes("prepare-test-db")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
