import { execSync } from "node:child_process";
import { ensureDatabase, migrate } from "../scripts/prepare-test-db";
import { e2eDatabaseUrl } from "../playwright.config";

/** Creates, migrates and seeds the E2E database before the browser tests run. */
export default async function globalSetup() {
  const url = e2eDatabaseUrl();
  await ensureDatabase(url);
  migrate(url);
  execSync("npx tsx scripts/seed.ts --reset", {
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "test", DATABASE_URL: url, SEED_PROFILE: "e2e" },
  });
}
