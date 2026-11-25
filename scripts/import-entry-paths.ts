/**
 * Creates the centre's entry paths and maps the old app's entry path ids onto them (D-718).
 *
 *   npx tsx scripts/import-entry-paths.ts [--dry-run]
 *
 * The old app packed the job family into the name («طرح استعدادیابی چمران یک - گروه مالی»: 6
 * values for one programme). Here a programme is one path with its target families, and each old
 * id is kept in `entry_path_legacy_keys` as (path, family) so competencies, assessment tools and
 * assignments of the old app can be migrated later (phase 12) without guessing.
 *
 * - Paths are matched by name (folded with searchKey); existing ones are left untouched.
 * - Job families are matched by name; «منابع انسانی» of the old app is «توسعه منابع انسانی».
 * - Everything is validated first; nothing is written if a family is missing.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { searchKey } from "../lib/normalize";

type Path = {
  name: string;
  kind: "talent" | "appointment" | "development";
  families: string[];
  sortOrder: number;
};

const CHAMRAN_1 = "طرح استعدادیابی چمران ۱";
const APPOINTMENTS = "کانون انتصابات مدیریتی";

const PATHS: Path[] = [
  { name: APPOINTMENTS, kind: "appointment", families: [], sortOrder: 1 },
  {
    name: CHAMRAN_1,
    kind: "talent",
    families: ["مدیریت عامل", "مالی", "حقوقی", "توسعه منابع انسانی", "روابط عمومی", "بازرگانی و فروش"],
    sortOrder: 2,
  },
  { name: "طرح استعدادیابی چمران ۲", kind: "talent", families: [], sortOrder: 3 },
  { name: "دوره‌های توسعه‌ای", kind: "development", families: [], sortOrder: 4 },
];

/** Old Mongo `assignmententrypaths` → (path, family). */
const LEGACY: { id: string; name: string; path: string; family: string | null }[] = [
  ...(
    [
      ["6a100c1a67a164c023d98936", "بازرگانی و فروش", "بازرگانی و فروش"],
      ["6a100c3767a164c023d98938", "منابع انسانی", "توسعه منابع انسانی"],
      ["6a100c4067a164c023d9893a", "مالی", "مالی"],
      ["6a100c5767a164c023d9893c", "حقوقی", "حقوقی"],
      ["6a100c6667a164c023d9893e", "روابط عمومی", "روابط عمومی"],
      ["6a100c7767a164c023d98940", "مدیریت عامل", "مدیریت عامل"],
    ] as const
  ).map(([id, group, family]) => ({
    id,
    name: `طرح استعدادیابی چمران یک - گروه ${group}`,
    path: CHAMRAN_1,
    family,
  })),
  { id: "6a6cdf6334650baa11eeb8b4", name: APPOINTMENTS, path: APPOINTMENTS, family: null },
];

const dryRun = process.argv.includes("--dry-run");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });

async function main() {
  const families = await db.jobFamily.findMany({ select: { id: true, name: true } });
  const familyId = new Map(families.map((f) => [searchKey(f.name), f.id]));
  const wanted = new Set([
    ...PATHS.flatMap((p) => p.families),
    ...LEGACY.flatMap((l) => (l.family ? [l.family] : [])),
  ]);
  const missing = [...wanted].filter((n) => !familyId.has(searchKey(n)));
  if (missing.length) {
    for (const n of missing) console.log(`  ✗ گروه شغلی «${n}» یافت نشد`);
    console.log("aborted: nothing was written");
    process.exitCode = 1;
    return;
  }

  const existing = await db.assignmentEntryPath.findMany({ select: { id: true, name: true } });
  const pathId = new Map(existing.map((p) => [searchKey(p.name), p.id]));
  const toCreate = PATHS.filter((p) => !pathId.has(searchKey(p.name)));
  console.log(`paths: ${toCreate.length} to create, ${PATHS.length - toCreate.length} already exist`);
  console.log(`legacy keys: ${LEGACY.length}`);
  if (dryRun) return;

  await db.$transaction(async (tx) => {
    for (const p of toCreate) {
      const row = await tx.assignmentEntryPath.create({
        data: {
          name: p.name,
          kind: p.kind,
          sortOrder: p.sortOrder,
          families: { create: p.families.map((n) => ({ jobFamilyId: familyId.get(searchKey(n))! })) },
        },
      });
      pathId.set(searchKey(p.name), row.id);
    }
    for (const l of LEGACY) {
      const data = {
        legacyName: l.name,
        entryPathId: pathId.get(searchKey(l.path))!,
        jobFamilyId: l.family ? familyId.get(searchKey(l.family))! : null,
      };
      await tx.entryPathLegacyKey.upsert({
        where: { legacyId: l.id },
        create: { legacyId: l.id, ...data },
        update: data,
      });
    }
  });
  console.log(`created ${toCreate.length} paths, mapped ${LEGACY.length} legacy ids`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
