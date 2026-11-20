/**
 * Seeds sample data. Idempotent (upserts). `--reset` empties all tables first (E2E only).
 * Each phase adds its own seed step to `steps`.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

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
