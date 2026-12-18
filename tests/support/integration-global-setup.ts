import "dotenv/config";
import { testDatabaseUrl } from "../../lib/test-database";
import { ensureDatabase, migrate } from "../../scripts/prepare-test-db";

/** Runs once before integration tests: create + migrate the test database. */
export default async function setup() {
  const url = testDatabaseUrl(process.env.DATABASE_URL_TEST, "test");
  await ensureDatabase(url);
  migrate(url);
}
