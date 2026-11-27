/**
 * DEMO-2026-11 — the presentation scenario (guide: docs/demo-2026-11.md). Local dev DB only; every
 * record is marked DEMO-2026-11 and built through the real services. Needs the real competency
 * catalogue (scripts/import-competencies.ts) and the seeded demo accounts.
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/demo-2026-11.ts           # (re)create
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/demo-2026-11.ts --remove  # delete it
 *
 * A run first removes the previous DEMO-2026-11 data (and nothing else), so it never duplicates.
 * The ids of the main presentation pages are written to scripts/demo-2026-11/last-run.json.
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { app } from "./scenario/common";
import { removeDemo } from "./demo-2026-11/remove";
import { stage1, type Ctx } from "./demo-2026-11/s1-org";
import { stage2 } from "./demo-2026-11/s2-centres";
import { stage3 } from "./demo-2026-11/s3-learning";
import { stage4 } from "./demo-2026-11/s4-organizing";

function assertSafeDb() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
    throw new Error(`Refusing to write: DB host «${url.hostname}» / NODE_ENV «${process.env.NODE_ENV}» is not a local dev DB`);
  }
}

async function main() {
  assertSafeDb();
  await removeDemo();
  if (process.argv.includes("--remove")) return console.log("removed");
  const ctx: Ctx = {};
  const log = (s: string) => console.log(`■ ${s}`);
  await stage1(ctx, log);
  await stage2(ctx, log);
  await stage3(ctx, log);
  await stage4(ctx, log);
  const pick = Object.fromEntries(
    Object.entries(ctx).filter(([k]) => /^(person|centre|model|course|run|idp|certificate|path):|^(contract|core|need|decision|postTarget|plan)$/.test(k)),
  );
  writeFileSync("scripts/demo-2026-11/last-run.json", JSON.stringify(pick, null, 1));
  console.log("ids → scripts/demo-2026-11/last-run.json");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
