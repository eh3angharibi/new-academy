/**
 * Seeds sample data. Idempotent (upserts). `--reset` empties all tables first (E2E only).
 * Each phase adds its own seed step to `steps`.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client";
import { normalizeMobile } from "../lib/normalize";
import { testDatabaseUrl } from "../lib/test-database";
import { DEMO_PASSWORD, DEMO_USERS } from "./seed-data/demo-users";
import { seedCenterReviewCriteria } from "./seed-data/center-review-criteria";
import { seedJobFamilies } from "./seed-data/job-families";
import { seedPersonVocabulary } from "./seed-data/person-vocabulary";
import { seedRatingScales } from "./seed-data/rating-scales";
import { seedSystemRoles } from "./seed-data/roles";

type SeedStep = { name: string; run: (db: PrismaClient) => Promise<void> };

const steps: SeedStep[] = [
  {
    name: "app-meta",
    run: async (db) => {
      await db.appMeta.upsert({
        where: { key: "seeded_at" },
        create: { key: "seeded_at", value: new Date().toISOString() },
        update: { value: new Date().toISOString() },
      });
    },
  },
  { name: "system-roles", run: seedSystemRoles },
  {
    name: "super-admin",
    run: async (db) => {
      const mobile = normalizeMobile(process.env.SEED_ADMIN_MOBILE ?? "");
      const password = process.env.SEED_ADMIN_PASSWORD;
      if (!mobile || !password) return console.log("  (SEED_ADMIN_MOBILE/PASSWORD not set — skipped)");
      await db.user.upsert({
        where: { mobile },
        create: {
          mobile,
          firstName: "ادمین",
          lastName: "کل",
          roleSlug: "super_admin",
          passwordHash: await bcrypt.hash(password, 10),
        },
        update: {},
      });
    },
  },
  {
    name: "demo-users",
    run: async (db) => {
      if (process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test") return;
      const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
      for (const u of DEMO_USERS) {
        await db.user.upsert({
          where: { mobile: u.mobile },
          create: { ...u, passwordHash },
          update: { roleSlug: u.roleSlug, isActive: true, passwordHash },
        });
      }
    },
  },
  { name: "person-vocabulary", run: seedPersonVocabulary },
  { name: "job-families", run: seedJobFamilies },
  { name: "rating-scales", run: seedRatingScales },
  { name: "center-review-criteria", run: seedCenterReviewCriteria },
];

async function reset(db: PrismaClient) {
  const rows = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (rows.length) {
    await db.$executeRawUnsafe(
      `TRUNCATE ${rows.map((r) => `"public"."${r.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`,
    );
  }
}

async function main() {
  if (process.argv.includes("--reset")) {
    if (process.env.NODE_ENV !== "test" || process.env.SEED_PROFILE !== "e2e") {
      throw new Error("Reset is restricted to Playwright test setup");
    }
    testDatabaseUrl(process.env.DATABASE_URL, "e2e");
  }
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });
  try {
    if (process.argv.includes("--reset")) await reset(db);
    for (const step of steps) {
      await step.run(db);
      console.log(`seed: ${step.name} ✓`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
