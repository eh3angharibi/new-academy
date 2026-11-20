import "dotenv/config";
import { afterAll } from "vitest";

// Point every Prisma client created in tests at the test database.
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
Object.assign(process.env, { NODE_ENV: "test" });
process.env.SMS_DRIVER = "console";

afterAll(async () => {
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
