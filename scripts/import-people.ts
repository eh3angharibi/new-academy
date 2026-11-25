/**
 * Imports person profiles from a spreadsheet exported as JSON rows (first row = headers).
 *
 *   npx tsx scripts/import-people.ts <rows.json> [--dry-run] [--create-missing] [--aliases <aliases.json>]
 *
 * - Headers are matched by Persian label (see COLUMNS); unknown headers are reported and ignored.
 * - Pick-list values are matched to person-vocabulary items with `searchKey` (Arabic letters,
 *   digits, ZWNJ folded). `--aliases` maps file wordings to existing names per field
 *   (`{ "contractType": { "قرارداد مدت معین": "قرارداد کار موقت (مدت‌معین)" } }`).
 *   Unmatched values abort the import unless `--create-missing` adds them.
 * - Counties must belong to the row's province. Phones/national IDs are normalized and every row
 *   is validated with the same `personSchema` the form uses.
 * - Idempotent: a row whose national ID already exists is skipped. Each created profile is
 *   written to the audit log (actor: none, source: import).
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { normalizeMobile, normalizeTitle, searchKey, toEnglishDigits } from "../lib/normalize";
import { PERSON_VOCABULARY_FIELDS, type PersonVocabularyField } from "../modules/people/constants";
import { personSchema } from "../modules/people/schema";

type Column = "firstName" | "lastName" | "age" | "mobile" | "nationalId" | PersonVocabularyField;

/** Accepted header labels per field (compared with searchKey). */
const COLUMNS: Record<Column, string[]> = {
  firstName: ["نام"],
  lastName: ["نام خانوادگی"],
  age: ["سن"],
  mobile: ["شماره تماس", "شماره موبایل", "موبایل"],
  nationalId: ["کد ملی"],
  gender: ["جنسیت"],
  maritalStatus: ["وضعیت تاهل", "وضعیت تأهل"],
  contractType: ["نوع قرار داد", "نوع قرارداد"],
  educationLevel: ["مقطع تحصیلی", "تحصیلات"],
  fieldOfStudy: ["رشته تحصیلی", "رشته"],
  university: ["دانشگاه"],
  universityType: ["نوع دانشگاه"],
  recruitmentMethod: ["روش جذب"],
  province: ["استان"],
  county: ["شهرستان"],
};

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const createMissing = args.includes("--create-missing");
const aliasFile = args.includes("--aliases") ? args[args.indexOf("--aliases") + 1] : undefined;
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--aliases");
if (!file) {
  console.error("usage: tsx scripts/import-people.ts <rows.json> [--dry-run] [--create-missing]");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });

function mapHeaders(header: (string | null)[]): Partial<Record<Column, number>> {
  const out: Partial<Record<Column, number>> = {};
  header.forEach((h, i) => {
    const key = searchKey(h);
    const col = (Object.keys(COLUMNS) as Column[]).find((c) => COLUMNS[c].some((l) => searchKey(l) === key));
    if (col) out[col] = i;
    else console.warn(`  ignored column «${h}»`);
  });
  return out;
}

type Item = { id: string; name: string; parentId: string | null };

async function main() {
  const raw = JSON.parse(readFileSync(path.resolve(file!), "utf8")) as { rows: (string | null)[][] };
  const [header, ...body] = raw.rows;
  const cols = mapHeaders(header!);
  for (const c of ["firstName", "lastName"] as const)
    if (cols[c] === undefined) throw new Error(`missing column ${c}`);
  const cell = (r: (string | null)[], c: Column) => {
    const i = cols[c];
    const v = i === undefined ? null : r[i];
    return v == null || String(v).trim() === "" ? null : normalizeTitle(String(v));
  };

  // File wording → system name, per vocabulary field.
  const aliases = new Map<string, string>();
  if (aliasFile) {
    const json = JSON.parse(readFileSync(path.resolve(aliasFile), "utf8")) as Record<
      string,
      Record<string, string>
    >;
    for (const [field, map] of Object.entries(json)) {
      if (!PERSON_VOCABULARY_FIELDS.some((f) => f.field === field))
        throw new Error(`unknown alias field ${field}`);
      for (const [from, to] of Object.entries(map))
        aliases.set(`${field}:${searchKey(from)}`, normalizeTitle(to));
    }
  }
  const vocabCell = (r: (string | null)[], field: PersonVocabularyField) => {
    const v = cell(r, field);
    return v ? (aliases.get(`${field}:${searchKey(v)}`) ?? v) : null;
  };

  // Vocabulary lookup per field: searchKey(name) → item.
  const vocab = new Map<PersonVocabularyField, Map<string, Item>>();
  const load = async () => {
    for (const f of PERSON_VOCABULARY_FIELDS) {
      const items = await db.personVocabularyItem.findMany({ where: { kind: f.kind } });
      vocab.set(f.field, new Map(items.map((i) => [searchKey(i.name), i])));
    }
  };
  await load();

  // 1) Unmatched pick-list values.
  const missing = new Map<PersonVocabularyField, Map<string, string | null>>(); // value → province name
  for (const r of body) {
    for (const f of PERSON_VOCABULARY_FIELDS) {
      const v = vocabCell(r, f.field);
      if (v && !vocab.get(f.field)!.has(searchKey(v))) {
        if (!missing.has(f.field)) missing.set(f.field, new Map());
        missing.get(f.field)!.set(v, f.field === "county" ? vocabCell(r, "province") : null);
      }
    }
  }
  for (const [field, values] of missing) {
    const label = PERSON_VOCABULARY_FIELDS.find((f) => f.field === field)!.label;
    console.log(`  missing ${label}: ${[...values.keys()].join(" | ")}`);
  }
  if (missing.size && !createMissing) {
    console.log(
      dryRun ? "  (dry run) re-run with --create-missing to add them" : "aborted: unmatched values",
    );
    if (!dryRun) process.exit(2);
  }
  if (missing.size && createMissing && !dryRun) {
    // Provinces before counties so a new county can find its province.
    const order = [...missing.keys()].sort((a, b) => (a === "county" ? 1 : b === "county" ? -1 : 0));
    for (const field of order) {
      const kind = PERSON_VOCABULARY_FIELDS.find((f) => f.field === field)!.kind;
      const max = await db.personVocabularyItem.aggregate({ where: { kind }, _max: { sortOrder: true } });
      let sort = (max._max.sortOrder ?? 0) + 10;
      for (const [name, provinceName] of missing.get(field)!) {
        const parentId =
          kind === "county" ? (vocab.get("province")!.get(searchKey(provinceName))?.id ?? null) : null;
        if (kind === "county" && !parentId) throw new Error(`no province for county «${name}»`);
        await db.personVocabularyItem.create({ data: { kind, name, parentId, sortOrder: sort } });
        sort += 10;
        console.log(`  + ${kind}: ${name}`);
      }
      await load();
    }
  }

  // 2) Rows → validated profiles.
  const existing = new Set(
    (await db.personProfile.findMany({ select: { nationalId: true } })).map((p) => p.nationalId),
  );
  const seen = new Set<string>();
  const errors: string[] = [];
  const toCreate: { line: number; data: ReturnType<typeof personSchema.parse> }[] = [];
  let skipped = 0;

  body.forEach((r, idx) => {
    const line = idx + 2;
    if (r.every((v) => v == null || String(v).trim() === "")) return;
    const ids: Record<string, string | null> = {};
    const rowErrors: string[] = [];
    for (const f of PERSON_VOCABULARY_FIELDS) {
      const v = vocabCell(r, f.field);
      const item = v ? vocab.get(f.field)!.get(searchKey(v)) : undefined;
      if (v && !item && !(dryRun && createMissing)) rowErrors.push(`${f.label} «${v}» not found`);
      ids[`${f.field}Id`] = item?.id ?? null;
    }
    const county = vocabCell(r, "county");
    const countyItem = county ? vocab.get("county")!.get(searchKey(county)) : undefined;
    if (countyItem && countyItem.parentId !== ids.provinceId) {
      rowErrors.push(`county «${county}» is not in province «${cell(r, "province")}»`);
    }
    const mobileRaw = cell(r, "mobile");
    const parsed = personSchema.safeParse({
      firstName: cell(r, "firstName"),
      lastName: cell(r, "lastName"),
      age: cell(r, "age"),
      nationalId: cell(r, "nationalId") && toEnglishDigits(cell(r, "nationalId")!).padStart(10, "0"),
      // «-» and other digit-less placeholders mean «no number».
      mobile: mobileRaw && /\d/.test(mobileRaw) ? (normalizeMobile(mobileRaw) ?? mobileRaw) : null,
      ...ids,
      employmentStatus: "employed",
      isActive: true,
    });
    if (!parsed.success) {
      for (const i of parsed.error.issues) rowErrors.push(`${i.path.join(".")}: ${i.message}`);
    }
    if (rowErrors.length || !parsed.success) {
      errors.push(`row ${line} (${cell(r, "firstName")} ${cell(r, "lastName")}): ${rowErrors.join("; ")}`);
      return;
    }
    const nid = parsed.data.nationalId;
    if (nid && (existing.has(nid) || seen.has(nid))) {
      skipped += 1;
      return;
    }
    if (nid) seen.add(nid);
    toCreate.push({ line, data: parsed.data });
  });

  for (const e of errors) console.log(`  ✗ ${e}`);
  console.log(
    `rows: ${body.length} · to create: ${toCreate.length} · already present (skipped): ${skipped} · errors: ${errors.length}`,
  );
  if (dryRun) return;
  if (errors.length) {
    console.log("aborted: fix the rows above (nothing was written)");
    process.exit(2);
  }

  await db.$transaction(
    async (tx) => {
      for (const { data } of toCreate) {
        const p = await tx.personProfile.create({ data });
        await tx.adminChangeLog.create({
          data: {
            action: "create",
            resource: "people",
            resourceId: p.id,
            summary: p.nationalId
              ? `${p.firstName} ${p.lastName} (${p.nationalId})`
              : `${p.firstName} ${p.lastName}`,
            metadata: { source: "import", file: path.basename(file!) },
          },
        });
      }
    },
    { timeout: 120_000 },
  );
  console.log(`created ${toCreate.length} profiles`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
