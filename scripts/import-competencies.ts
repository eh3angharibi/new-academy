/**
 * Imports the competency catalogue of «کانون انتصابات مدیریتی» (AM) and «طرح استعدادیابی چمران ۱»
 * (scripts/seed-data/competencies-am-chamran.ts) through the competency service (D-1501).
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competencies.ts --dry-run
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competencies.ts
 *
 * - A title that appears in several categories / programmes becomes ONE catalogue competency (the
 *   catalogue is foundation-wide; the family context comes from the competency model, D-804).
 * - Codes: «SP-NNN» for specialized, «GN-NNN» for general, numbered in the order of first
 *   appearance in the source; the description keeps every source slot (e.g. «AM / CP / COM1»).
 * - Re-runnable: a title already in the catalogue (folded with searchKey) is left untouched.
 * - No competency model is created: expected scores and levels are business data still to be given.
 */
import "dotenv/config";
import { searchKey } from "../lib/normalize";
import { app, adminUser } from "./scenario/common";
import { GENERAL, GROUPS, PROGRAMS } from "./seed-data/competencies-am-chamran";

type Entry = { name: string; category: "general" | "specialized"; sources: string[]; families: Set<string> };

function plan(): Entry[] {
  const byKey = new Map<string, Entry>();
  for (const g of GROUPS) {
    g.comps.forEach((name, i) => {
      const k = searchKey(name);
      const e = byKey.get(k) ?? { name, category: GENERAL.has(name) ? "general" : "specialized", sources: [], families: new Set() };
      const src = `${g.program} / ${g.code} / COM${i + 1} (${PROGRAMS[g.program]} — ${g.label})`;
      if (!e.sources.includes(src)) e.sources.push(src);
      e.families.add(g.family);
      byKey.set(k, e);
    });
  }
  return [...byKey.values()];
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const entries = plan();
  const db = await app();
  const families = new Set((await db.jobFamily.findMany({ select: { name: true } })).map((f) => searchKey(f.name)));
  const missing = [...new Set(GROUPS.map((g) => g.family))].filter((f) => !families.has(searchKey(f)));
  if (missing.length) {
    console.log(`✗ job families not found: ${missing.join("، ")} — nothing written`);
    process.exitCode = 1;
    return;
  }
  const existing = new Set((await db.competency.findMany({ select: { name: true } })).map((c) => searchKey(c.name)));
  const codes = new Set((await db.competency.findMany({ select: { code: true } })).flatMap((c) => (c.code ? [c.code] : [])));
  const { competencySchema } = await import("../modules/competencies/schema");
  const { competencyService } = await import("../modules/competencies/service");
  const user = dryRun ? null : await adminUser();
  const seq = { general: 0, specialized: 0 };
  let created = 0;
  let skipped = 0;
  for (const [i, e] of entries.entries()) {
    const prefix = e.category === "general" ? "GN" : "SP";
    let code: string;
    do code = `${prefix}-${String(++seq[e.category]).padStart(3, "0")}`;
    while (codes.has(code));
    const line = `${code}  [${e.category === "general" ? "عمومی" : "تخصصی"}]  ${e.name}  ← ${e.sources.length} منبع`;
    if (existing.has(searchKey(e.name))) {
      skipped++;
      console.log(`= ${line} (از قبل هست؛ دست نخورد)`);
      continue;
    }
    if (!dryRun) {
      await competencyService.create(user!, competencySchema.parse({
        name: e.name, code, category: e.category, scoring: "scored", sortOrder: (i + 1) * 10,
        description: `منبع: ${e.sources.join(" · ")}`,
        indicators: [],
      }));
    }
    codes.add(code);
    created++;
    console.log(`+ ${line}`);
  }
  const slots = GROUPS.reduce((n, g) => n + g.comps.length, 0);
  console.log(`\n${dryRun ? "[dry-run] " : ""}${slots} source slots → ${entries.length} distinct competencies: ${created} created, ${skipped} already present`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
