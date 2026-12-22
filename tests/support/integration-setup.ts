import "dotenv/config";
import os from "node:os";
import path from "node:path";
import { afterAll } from "vitest";
import { testDatabaseUrl } from "../../lib/test-database";

// Point every Prisma client created in tests at the test database.
process.env.DATABASE_URL = testDatabaseUrl(process.env.DATABASE_URL_TEST, "test");
Object.assign(process.env, { NODE_ENV: "test" });
process.env.SMS_DRIVER = "console";
process.env.SMS_LOGIN_DRIVER = "";
process.env.SMSIR_API_KEY = "";
// Uploaded files of tests never land in the developer's storage folder.
process.env.UPLOAD_DIR = path.join(os.tmpdir(), "new-academy-test-uploads");

afterAll(async () => {
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
