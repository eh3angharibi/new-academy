import "dotenv/config";
import { ensureDatabase, migrate } from "../../scripts/prepare-test-db";

/** Runs once before integration tests: create + migrate the test database. */
export default async function setup() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error("DATABASE_URL_TEST must be set for integration tests (see .env.example)");
  await ensureDatabase(url);
  migrate(url);
}
