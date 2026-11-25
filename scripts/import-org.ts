/**
 * Imports holdings and companies of the old app into the organisation tree.
 *
 *   npx tsx scripts/import-org.ts <org.json> [--dry-run] [--root "بنیاد مستضعفان انقلاب اسلامی"]
 *
 * `org.json` = `{ holdings: [...], companies: [...] }` as stored in the old Mongo collections
 * (`_id`, `name`, `shortName`, `industry`, `domain`, `kind`, `province`, `holding`, dates…).
 *
 * - The holding named `--root` becomes the tree root (the foundation); every other holding is
 *   placed under it, and every company under its holding (the root's own companies directly
 *   under the root). `legacy_id` keeps the Mongo `_id`, so re-running skips what exists.
 * - domain «کشوری/بین‌المللی» → national/international; kind «متمرکز/غیرمتمرکز» →
 *   centralized/decentralized; province is matched to the province vocabulary (searchKey).
 * - Everything is validated first; nothing is written if any row has a problem.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { normalizeTitle, searchKey } from "../lib/normalize";

type MongoHolding = {
  _id: string;
  name: string;
  shortName?: string;
  industry?: string;
  domain?: string;
  kind?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};
type MongoCompany = MongoHolding & { holding: string; province?: string };

const DOMAIN: Record<string, string> = {
  [searchKey("کشوری")]: "national",
  [searchKey("بین‌المللی")]: "international",
};
const MODEL: Record<string, string> = {
  [searchKey("متمرکز")]: "centralized",
  [searchKey("غیرمتمرکز")]: "decentralized",
};

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const rootName = args.includes("--root") ? args[args.indexOf("--root") + 1] : "بنیاد مستضعفان انقلاب اسلامی";
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--root");
if (!file) {
  console.error('usage: tsx scripts/import-org.ts <org.json> [--dry-run] [--root "<name>"]');
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });

const text = (v: string | undefined | null) => (v && v.trim() ? normalizeTitle(v) : null);
const date = (v: string | undefined) => (v ? new Date(v) : undefined);

async function main() {
  const { holdings, companies } = JSON.parse(readFileSync(path.resolve(file!), "utf8")) as {
    holdings: MongoHolding[];
    companies: MongoCompany[];
  };
  const errors: string[] = [];
  const root = holdings.find((h) => searchKey(h.name) === searchKey(rootName));
  if (!root) throw new Error(`root holding «${rootName}» not found in the file`);

  const provinces = new Map(
    (await db.personVocabularyItem.findMany({ where: { kind: "province" } })).map((p) => [
      searchKey(p.name),
      p.id,
    ]),
  );
  const existing = new Set(
    (await db.orgUnit.findMany({ where: { legacyId: { not: null } }, select: { legacyId: true } })).map(
      (u) => u.legacyId,
    ),
  );

  const holdingData = (h: MongoHolding) => {
    const domain = h.domain ? DOMAIN[searchKey(h.domain)] : null;
    const model = h.kind ? MODEL[searchKey(h.kind)] : null;
    if (h.domain && !domain) errors.push(`holding «${h.name}»: unknown domain «${h.domain}»`);
    if (h.kind && !model) errors.push(`holding «${h.name}»: unknown kind «${h.kind}»`);
    return {
      legacyId: h._id,
      kind: "holding",
      name: normalizeTitle(h.name),
      shortName: text(h.shortName),
      industry: text(h.industry),
      domain: domain ?? null,
      operatingModel: model ?? null,
      isActive: h.isActive ?? true,
      createdAt: date(h.createdAt),
      updatedAt: date(h.updatedAt),
    };
  };

  const companyData = (c: MongoCompany) => {
    const provinceId = c.province ? provinces.get(searchKey(c.province)) : null;
    if (c.province && !provinceId)
      errors.push(`company «${c.name}»: province «${c.province}» not in vocabulary`);
    return {
      legacyId: c._id,
      kind: "company",
      name: normalizeTitle(c.name),
      shortName: text(c.shortName),
      provinceId: provinceId ?? null,
      isActive: c.isActive ?? true,
      createdAt: date(c.createdAt),
      updatedAt: date(c.updatedAt),
    };
  };

  // Children per parent (by Mongo id), with sibling-name checks like the service.
  const holdingIds = new Set(holdings.map((h) => h._id));
  const childrenOf = new Map<
    string,
    { data: ReturnType<typeof companyData> | ReturnType<typeof holdingData> }[]
  >();
  const add = (parent: string, data: ReturnType<typeof companyData> | ReturnType<typeof holdingData>) => {
    if (!childrenOf.has(parent)) childrenOf.set(parent, []);
    const siblings = childrenOf.get(parent)!;
    if (siblings.some((s) => searchKey(s.data.name) === searchKey(data.name))) {
      errors.push(`duplicate name «${data.name}» under the same parent`);
    }
    siblings.push({ data });
  };
  for (const h of holdings) if (h._id !== root._id) add(root._id, holdingData(h));
  for (const c of companies) {
    if (!holdingIds.has(c.holding)) errors.push(`company «${c.name}»: unknown holding ${c.holding}`);
    else add(c.holding, companyData(c));
  }
  const rootData = holdingData(root);

  const total = 1 + [...childrenOf.values()].reduce((n, l) => n + l.length, 0);
  const skipped = [rootData, ...[...childrenOf.values()].flat().map((x) => x.data)].filter((d) =>
    existing.has(d.legacyId),
  ).length;
  for (const e of errors) console.log(`  ✗ ${e}`);
  console.log(
    `units: ${total} (1 root, ${holdings.length - 1} holdings, ${companies.length} companies) · already present: ${skipped} · errors: ${errors.length}`,
  );
  if (dryRun) return;
  if (errors.length) {
    console.log("aborted: nothing was written");
    process.exit(2);
  }

  let created = 0;
  await db.$transaction(
    async (tx) => {
      const idOf = new Map<string, string>(); // Mongo id → org unit id
      const upsert = async (
        data: typeof rootData | ReturnType<typeof companyData>,
        parentId: string | null,
      ) => {
        const found = await tx.orgUnit.findUnique({ where: { legacyId: data.legacyId } });
        if (found) return found.id;
        const row = await tx.orgUnit.create({ data: { ...data, parentId } });
        await tx.adminChangeLog.create({
          data: {
            action: "create",
            resource: "org_units",
            resourceId: row.id,
            summary: `${data.kind === "holding" ? "هلدینگ / گروه" : "شرکت / سازمان"}: ${data.name}`,
            metadata: { source: "import", file: path.basename(file!), legacyId: data.legacyId },
          },
        });
        created += 1;
        return row.id;
      };
      idOf.set(root._id, await upsert(rootData, null));
      // Holdings first (under the root), then every holding's companies.
      for (const { data } of childrenOf.get(root._id) ?? []) {
        if (data.kind === "holding") idOf.set(data.legacyId, await upsert(data, idOf.get(root._id)!));
      }
      for (const [parent, list] of childrenOf) {
        for (const { data } of list) {
          if (data.kind === "company") await upsert(data, idOf.get(parent)!);
        }
      }
    },
    { timeout: 120_000 },
  );
  console.log(`created ${created} units`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
