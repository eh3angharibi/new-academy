/**
 * Full TEST scenario for احسان غریبی and مهدی فرهادی through every module, documented step by step
 * (docs/scenario.md). Every write goes through the admin forms' services and zod schemas.
 *
 *   npx tsx --conditions=react-server scripts/scenario.ts           # remove the old run, create all
 *   npx tsx --conditions=react-server scripts/scenario.ts --remove  # delete it
 */
import "dotenv/config";
import { app, type Ctx } from "./scenario/common";
import { removeScenario } from "./scenario/remove";
import { stage1 } from "./scenario/s1-structure";
import { stage2 } from "./scenario/s2-competency";
import { stage3 } from "./scenario/s3-centre";
import { stage4 } from "./scenario/s4-learning";
import { stage5 } from "./scenario/s5-organizing";

async function main() {
  await removeScenario();
  if (process.argv.includes("--remove")) return console.log("removed");
  const ctx: Ctx = {};
  await stage1(ctx);
  await stage2(ctx);
  await stage3(ctx);
  await stage4(ctx);
  await stage5(ctx);
  console.log(`\nIDS ${JSON.stringify({ ehsan: ctx.ehsan, mehdi: ctx.mehdi, c1: ctx["centre:c1"], c2: ctx["centre:c2"], model: ctx.model })}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
