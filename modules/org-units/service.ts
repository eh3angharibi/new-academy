import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerFieldLabels, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { assertVocabularyItem } from "@/modules/person-vocabulary/service";
import {
  canNest,
  kindHasField,
  orgDomainLabel,
  orgOperatingModelLabel,
  ORG_UNIT_KIND_KEYS,
  orgUnitKindLabel,
  type OrgUnitKind,
} from "./kinds";
import type { OrgUnitDto, OrgUnitValues } from "./schema";

registerTableLabels({ org_units: "ساختار سازمانی" });
registerFieldLabels({ "org_units.code": "کد واحد" });

const UUID_RE = /^[0-9a-f-]{36}$/i;
const ORDER = [{ sortOrder: "asc" }, { name: "asc" }] as const;
const include = { province: { select: { name: true } } } as const;
type OrgUnit = Prisma.OrgUnitGetPayload<{ include: typeof include }>;

type Stats = { children: Map<string, number>; posts: Map<string, { posts: number; seats: number }> };

async function loadAll() {
  const [units, postGroups] = await Promise.all([
    db.orgUnit.findMany({ include, orderBy: [...ORDER] }),
    db.workPost.groupBy({ by: ["orgUnitId"], _count: { _all: true }, _sum: { capacity: true } }),
  ]);
  // Within a parent: sortOrder, then kind (holdings before companies before divisions …), then name.
  const rank = (k: string) => ORG_UNIT_KIND_KEYS.indexOf(k as OrgUnitKind);
  units.sort(
    (a, b) => a.sortOrder - b.sortOrder || rank(a.kind) - rank(b.kind) || a.name.localeCompare(b.name, "fa"),
  );
  const stats: Stats = { children: new Map(), posts: new Map() };
  for (const u of units) {
    if (u.parentId) stats.children.set(u.parentId, (stats.children.get(u.parentId) ?? 0) + 1);
  }
  for (const g of postGroups) {
    stats.posts.set(g.orgUnitId, { posts: g._count._all, seats: g._sum.capacity ?? 0 });
  }
  return { units, byId: new Map(units.map((u) => [u.id, u])), stats };
}

function pathOf(byId: Map<string, OrgUnit>, unit: OrgUnit): string[] {
  const out: string[] = [];
  let cur = unit.parentId ? byId.get(unit.parentId) : undefined;
  while (cur && out.length < 50) {
    out.unshift(cur.name);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return out;
}

function toDto(u: OrgUnit, byId: Map<string, OrgUnit>, stats: Stats): OrgUnitDto {
  const p = stats.posts.get(u.id);
  return {
    id: u.id,
    parentId: u.parentId,
    kind: u.kind as OrgUnitKind,
    kindLabel: orgUnitKindLabel(u.kind),
    name: u.name,
    shortName: u.shortName,
    code: u.code,
    industry: u.industry,
    domain: u.domain,
    domainLabel: orgDomainLabel(u.domain),
    operatingModel: u.operatingModel,
    operatingModelLabel: orgOperatingModelLabel(u.operatingModel),
    provinceId: u.provinceId,
    provinceName: u.province?.name ?? null,
    path: pathOf(byId, u),
    childCount: stats.children.get(u.id) ?? 0,
    postCount: p?.posts ?? 0,
    seatCount: p?.seats ?? 0,
    sortOrder: u.sortOrder,
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

/** Full path (root first, the unit itself last) of every unit, for labels in other modules. */
export async function orgUnitPaths(): Promise<Map<string, string[]>> {
  const units = await db.orgUnit.findMany({ select: { id: true, parentId: true, name: true } });
  const byId = new Map(units.map((u) => [u.id, u]));
  const out = new Map<string, string[]>();
  for (const u of units) {
    const path = [u.name];
    for (let p = u.parentId ? byId.get(u.parentId) : undefined; p && path.length < 50;) {
      path.unshift(p.name);
      p = p.parentId ? byId.get(p.parentId) : undefined;
    }
    out.set(u.id, path);
  }
  return out;
}

/**
 * The top-most holding above (or at) every unit — the holding a person's seat reports under in
 * holding-level reports (D-912). Units outside any holding are left out.
 */
export async function topHoldings(): Promise<Map<string, { id: string; name: string }>> {
  const units = await db.orgUnit.findMany({ select: { id: true, parentId: true, name: true, kind: true } });
  const byId = new Map(units.map((u) => [u.id, u]));
  const out = new Map<string, { id: string; name: string }>();
  for (const u of units) {
    let top: { id: string; name: string } | null = null;
    for (
      let p: typeof u | undefined = u, n = 0;
      p && n < 50;
      p = p.parentId ? byId.get(p.parentId) : undefined, n++
    ) {
      if (p.kind === "holding") top = { id: p.id, name: p.name };
    }
    if (top) out.set(u.id, top);
  }
  return out;
}

/** Holdings for pick-lists (path label). */
export async function holdingOptions(keepIds: string[] = []): Promise<{ value: string; label: string }[]> {
  const [rows, paths] = await Promise.all([
    db.orgUnit.findMany({
      where: {
        kind: "holding",
        OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])],
      },
      select: { id: true },
    }),
    orgUnitPaths(),
  ]);
  return rows
    .map((r) => ({
      value: r.id,
      label: (paths.get(r.id) ?? []).slice(1).join(" / ") || (paths.get(r.id) ?? [""])[0]!,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "fa"));
}

/** Every unit as «مسیر کامل» options (alphabetical by path), for the post form. */
export async function orgUnitOptions(): Promise<{ value: string; label: string }[]> {
  const [paths, units] = await Promise.all([
    orgUnitPaths(),
    db.orgUnit.findMany({ select: { id: true, isActive: true } }),
  ]);
  return units
    .map((u) => ({
      value: u.id,
      label: `${(paths.get(u.id) ?? []).join(" / ")}${u.isActive ? "" : " (غیرفعال)"}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "fa"));
}

/** Kind/parent rules, no cycles (a unit cannot move under itself), sibling names distinct. */
async function validate(data: OrgUnitValues, current?: { id: string; kind: string }) {
  await assertVocabularyItem("province", data.provinceId, "provinceId");
  const { byId, units } = await loadAll();
  const parent = data.parentId ? byId.get(data.parentId) : null;
  if (data.parentId && !parent) {
    throw badRequest("واحد والد معتبر نیست", { parentId: "واحد والد یافت نشد" });
  }
  if (!canNest(data.kind, parent?.kind ?? null)) {
    const msg = parent
      ? `«${orgUnitKindLabel(data.kind)}» نمی‌تواند زیرمجموعه‌ی «${orgUnitKindLabel(parent.kind)}» باشد`
      : `«${orgUnitKindLabel(data.kind)}» باید زیرمجموعه‌ی واحد دیگری باشد`;
    throw badRequest(msg, { kind: msg });
  }
  if (current && parent) {
    for (
      let cur: OrgUnit | undefined = parent;
      cur;
      cur = cur.parentId ? byId.get(cur.parentId) : undefined
    ) {
      if (cur.id === current.id) {
        throw badRequest("واحد نمی‌تواند زیرمجموعه‌ی خودش یا زیرمجموعه‌هایش شود", {
          parentId: "والد انتخاب‌شده زیرمجموعه‌ی همین واحد است",
        });
      }
    }
  }
  if (current && current.kind !== data.kind) {
    const bad = units.find((c) => c.parentId === current.id && !canNest(c.kind, data.kind));
    if (bad) {
      const msg = `زیرمجموعه‌ی «${bad.name}» با نوع جدید سازگار نیست`;
      throw badRequest(msg, { kind: msg });
    }
  }
  const siblings = units
    .filter((u) => (u.parentId ?? null) === (data.parentId ?? null) && u.id !== current?.id)
    .map((u) => u.name);
  assertDistinctName(siblings, data.name, `«${data.name}» در همین سطح قبلاً ثبت شده است`);
}

/** Normalizes names and clears the attributes the unit's kind does not carry. */
const toData = (d: OrgUnitValues) => ({
  ...d,
  name: normalizeTitle(d.name),
  shortName: d.shortName ? normalizeTitle(d.shortName) : null,
  code: d.code?.trim() || null,
  industry: kindHasField(d.kind, "industry") && d.industry ? normalizeTitle(d.industry) : null,
  domain: kindHasField(d.kind, "domain") ? d.domain : null,
  operatingModel: kindHasField(d.kind, "operatingModel") ? d.operatingModel : null,
  provinceId: kindHasField(d.kind, "province") ? d.provinceId : null,
});

export const orgUnitService: CrudService<OrgUnitValues, OrgUnitValues, OrgUnitDto> = {
  /** Flat list of the whole tree (ordered by sortOrder, name); the UI builds the hierarchy. */
  async list() {
    const { units, byId, stats } = await loadAll();
    return units.map((u) => toDto(u, byId, stats));
  },

  async get(_user, id) {
    if (!UUID_RE.test(id)) return null;
    const { byId, stats } = await loadAll();
    const u = byId.get(id);
    return u ? toDto(u, byId, stats) : null;
  },

  async create(_user, data) {
    const values = toData(data);
    await validate(values);
    const row = await db.orgUnit.create({ data: values });
    return (await this.get(_user, row.id))!;
  },

  async update(user, id, data) {
    const current = await db.orgUnit.findUnique({ where: { id } });
    if (!current) throw notFound();
    const values = toData(data);
    await validate(values, current);
    await db.orgUnit.update({ where: { id }, data: values });
    return (await this.get(user, id))!;
  },

  async remove(_user, id) {
    const children = await db.orgUnit.count({ where: { parentId: id } });
    if (children > 0) {
      throw conflict(
        "این واحد زیرمجموعه دارد؛ ابتدا زیرمجموعه‌ها را حذف یا جابه‌جا کنید یا آن را غیرفعال کنید",
      );
    }
    const posts = await db.workPost.count({ where: { orgUnitId: id } });
    if (posts > 0) {
      throw conflict("در این واحد پست تعریف شده است؛ ابتدا پست‌ها را حذف کنید یا واحد را غیرفعال کنید");
    }
    await db.orgUnit.delete({ where: { id } });
  },
};
