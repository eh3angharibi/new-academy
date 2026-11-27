/**
 * Builds the competency models of «کانون انتصابات مدیریتی» (AM) and «طرح استعدادیابی چمران ۱» from
 * scripts/seed-data/competencies-am-chamran.ts (D-1502), through the competency-model service.
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competency-models.ts --dry-run
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/import-competency-models.ts
 *
 * - One model per (programme × job family): the programme's entry path makes it specific to that
 *   programme (D-805), so it never applies to other centres. Categories that map to the same family
 *   (AM PRM + RM) form one model; repeated titles appear once.
 * - Levels: empty (every management level) — no level was given.
 * - Expected score 70 («پیشرفته» on the default scale), weight 1, required: a PLACEHOLDER until the
 *   real expectations are given. Models are created as DRAFTS; approval (date + resolution) is the
 *   committee's act and is done in the UI.
 * - Re-runnable: a model with the same name is left untouched. Competencies come from
 *   scripts/import-competencies.ts (run it first).
 */
import "dotenv/config";
import { searchKey } from "../lib/normalize";
import { adminUser, app } from "./scenario/common";
import { GROUPS, PROGRAMS } from "./seed-data/competencies-am-chamran";

const EXPECTED = 70;

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const db = await app();
  const [families, paths, comps, models] = await Promise.all([
    db.jobFamily.findMany({ select: { id: true, name: true } }),
    db.assignmentEntryPath.findMany({ select: { id: true, name: true } }),
    db.competency.findMany({ select: { id: true, name: true } }),
    db.competencyModel.findMany({ select: { name: true } }),
  ]);
  const familyId = new Map(families.map((f) => [searchKey(f.name), f.id]));
  const pathId = new Map(paths.map((p) => [searchKey(p.name), p.id]));
  const compId = new Map(comps.map((c) => [searchKey(c.name), c.id]));
  const have = new Set(models.map((m) => searchKey(m.name)));

  // (programme, family) → ordered unique competency titles + the source categories.
  const plan = new Map<string, { program: keyof typeof PROGRAMS; family: string; sure: boolean; codes: string[]; titles: string[] }>();
  for (const g of GROUPS) {
    const key = `${g.program}|${g.family}`;
    const p = plan.get(key) ?? { program: g.program, family: g.family, sure: true, codes: [], titles: [] };
    p.sure &&= g.familySure;
    p.codes.push(`${g.code} (${g.label})`);
    for (const t of g.comps) if (!p.titles.some((x) => searchKey(x) === searchKey(t))) p.titles.push(t);
    plan.set(key, p);
  }

  const problems: string[] = [];
  for (const p of plan.values()) {
    if (!familyId.has(searchKey(p.family))) problems.push(`گروه شغلی «${p.family}»`);
    if (!pathId.has(searchKey(PROGRAMS[p.program]))) problems.push(`نحوه‌ی ورود «${PROGRAMS[p.program]}»`);
    for (const t of p.titles) if (!compId.has(searchKey(t))) problems.push(`شایستگی «${t}»`);
  }
  if (problems.length) {
    console.log(`✗ not found: ${[...new Set(problems)].join("، ")} — nothing written (run import-competencies.ts first)`);
    process.exitCode = 1;
    return;
  }

  const { competencyModelSchema } = await import("../modules/competency-models/schema");
  const { competencyModelService } = await import("../modules/competency-models/service");
  const user = dryRun ? null : await adminUser();
  let created = 0;
  for (const p of plan.values()) {
    const name = `مدل شایستگی ${p.family} — ${PROGRAMS[p.program]}`;
    const line = `${name}  ← ${p.titles.length} شایستگی · منبع: ${p.program} / ${p.codes.join("، ")}${p.sure ? "" : " · نگاشت پیشنهادی"}`;
    if (have.has(searchKey(name))) {
      console.log(`= ${line} (از قبل هست؛ دست نخورد)`);
      continue;
    }
    if (!dryRun) {
      await competencyModelService.create(user!, competencyModelSchema.parse({
        name,
        familyId: familyId.get(searchKey(p.family)),
        levels: [],
        entryPathId: pathId.get(searchKey(PROGRAMS[p.program])),
        description:
          `منبع: ${p.program} / ${p.codes.join("، ")}. ` +
          `نمره‌ی مورد انتظار ${EXPECTED} برای همه‌ی شایستگی‌ها موقت است و باید پیش از تأیید با انتظار واقعی جایگزین شود.` +
          (p.sure ? "" : " نگاشت این دسته به گروه شغلی پیشنهادی است و تأیید لازم دارد."),
        items: p.titles.map((t) => ({ competencyId: compId.get(searchKey(t)), expectedScore: EXPECTED, weight: 1, isRequired: true })),
      }));
    }
    created++;
    console.log(`+ ${line}`);
  }
  console.log(`\n${dryRun ? "[dry-run] " : ""}${plan.size} models planned: ${created} created as draft`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
