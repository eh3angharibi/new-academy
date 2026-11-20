import "server-only";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, searchKey } from "@/lib/normalize";
import {
  PERSON_VOCABULARY_KEYS,
  vocabularyKindByKey,
  vocabularyParentKind,
  type PersonVocabularyKey,
} from "./kinds";
import type {
  PersonVocabularyDto,
  PersonVocabularyOption,
  personVocabularySchema,
  personVocabularyUpdateSchema,
} from "./schema";

registerTableLabels({ person_vocabulary_items: "واژگان فرد و استخدام" });

type CreateInput = z.output<typeof personVocabularySchema>;
type UpdateInput = z.output<typeof personVocabularyUpdateSchema>;

const ORDER = [{ sortOrder: "asc" }, { name: "asc" }] as const;

/** Hierarchical kinds (county) are grouped by their parent (province order) first. */
function orderFor(kind: PersonVocabularyKey): Prisma.PersonVocabularyItemOrderByWithRelationInput[] {
  const nested = !!vocabularyParentKind(vocabularyKindByKey(kind)!);
  return [
    ...(nested ? [{ parent: { sortOrder: "asc" as const } }, { parent: { name: "asc" as const } }] : []),
    ...ORDER,
  ];
}

const withParent = { parent: { select: { name: true } } } as const;
type Row = Prisma.PersonVocabularyItemGetPayload<{ include: typeof withParent }>;

function toDto(r: Row): PersonVocabularyDto {
  return {
    id: r.id,
    kind: r.kind as PersonVocabularyKey,
    name: r.name,
    parentId: r.parentId,
    parentName: r.parent?.name ?? null,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function parseKind(raw: string | null): PersonVocabularyKey {
  const kind = raw ? vocabularyKindByKey(raw) : undefined;
  if (!kind) throw badRequest("نوع واژگان معتبر نیست");
  return kind.key;
}

/**
 * Rejects a name that equals an existing one of the same kind after folding Arabic/Persian
 * letter variants, digits, ZWNJ and case («علي» = «علی», «۱۴۰۵» = «1405»). The DB unique
 * index (kind, name) is the last line of defence for exact duplicates under concurrency.
 */
async function assertUniqueName(kind: PersonVocabularyKey, name: string, exceptId?: string) {
  const key = searchKey(name);
  const siblings = await db.personVocabularyItem.findMany({
    where: { kind, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { name: true },
  });
  if (siblings.some((s) => searchKey(s.name) === key)) {
    const label = vocabularyKindByKey(kind)?.label ?? "مقدار";
    throw conflict(`${label} «${name}» قبلاً ثبت شده است`, { name: "این مقدار تکراری است" });
  }
}

/**
 * Hierarchical kinds (county) need a parent of the parent kind (province); other kinds never
 * have one. Returns the parentId to store.
 */
async function resolveParent(kind: PersonVocabularyKey, parentId: string | null): Promise<string | null> {
  const parentKind = vocabularyParentKind(vocabularyKindByKey(kind)!);
  if (!parentKind) return null;
  if (!parentId) {
    throw badRequest(`${parentKind.label} را انتخاب کنید`, { parentId: "این فیلد الزامی است" });
  }
  await assertVocabularyItem(parentKind.key, parentId, "parentId");
  return parentId;
}

export const personVocabularyService: CrudService<CreateInput, UpdateInput, PersonVocabularyDto> = {
  /** `?kind=<key>` is required; `?active=1` limits to active items; `?parentId=` to one parent. */
  async list(_user, query) {
    const kind = parseKind(query.get("kind"));
    const parentId = query.get("parentId");
    const rows = await db.personVocabularyItem.findMany({
      where: {
        kind,
        ...(query.get("active") === "1" ? { isActive: true } : {}),
        ...(parentId ? { parentId } : {}),
      },
      include: withParent,
      orderBy: orderFor(kind),
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const row = await db.personVocabularyItem.findUnique({ where: { id }, include: withParent });
    return row ? toDto(row) : null;
  },

  async create(_user, data) {
    const name = normalizeTitle(data.name);
    const parentId = await resolveParent(data.kind, data.parentId);
    await assertUniqueName(data.kind, name);
    const row = await db.personVocabularyItem.create({
      data: { kind: data.kind, name, parentId, sortOrder: data.sortOrder, isActive: data.isActive },
      include: withParent,
    });
    return toDto(row);
  },

  async update(_user, id, data) {
    const current = await db.personVocabularyItem.findUnique({ where: { id } });
    if (!current) throw notFound();
    const name = normalizeTitle(data.name);
    const kind = current.kind as PersonVocabularyKey;
    const parentId = await resolveParent(kind, data.parentId);
    await assertUniqueName(kind, name, id);
    const row = await db.personVocabularyItem.update({
      where: { id },
      data: { name, parentId, sortOrder: data.sortOrder, isActive: data.isActive },
      include: withParent,
    });
    return toDto(row);
  },

  async remove(_user, id) {
    const children = await db.personVocabularyItem.count({ where: { parentId: id } });
    if (children > 0) {
      throw conflict(
        `این مورد ${new Intl.NumberFormat("fa-IR").format(children)} زیرمجموعه دارد (مثلاً شهرستان‌های یک استان) و قابل حذف نیست؛ ابتدا آن‌ها را حذف یا جابه‌جا کنید یا این مورد را غیرفعال کنید`,
      );
    }
    // Referencing tables (person profiles, …) use onDelete: Restrict; the FK violation is
    // turned into a Persian 409 by toAppError («… استفاده شده است»).
    await db.personVocabularyItem.delete({ where: { id } });
  },
};

/** Number of items (and active items) per kind, for the hub page. */
export async function vocabularyCounts(): Promise<
  Record<PersonVocabularyKey, { total: number; active: number }>
> {
  const groups = await db.personVocabularyItem.groupBy({
    by: ["kind", "isActive"],
    _count: { _all: true },
  });
  const out = Object.fromEntries(PERSON_VOCABULARY_KEYS.map((k) => [k, { total: 0, active: 0 }])) as Record<
    PersonVocabularyKey,
    { total: number; active: number }
  >;
  for (const g of groups) {
    const c = out[g.kind as PersonVocabularyKey];
    if (!c) continue;
    c.total += g._count._all;
    if (g.isActive) c.active += g._count._all;
  }
  return out;
}

/**
 * Pick-list options for a kind, for forms in later modules. Inactive items are hidden from new
 * selections but `keepIds` (the record's current values) are always included so editing an old
 * record never silently drops its value.
 */
export async function vocabularyOptions(
  kind: PersonVocabularyKey,
  keepIds: (string | null | undefined)[] = [],
  opts: { parentId?: string } = {},
): Promise<PersonVocabularyOption[]> {
  const ids = keepIds.filter((v): v is string => !!v);
  const rows = await db.personVocabularyItem.findMany({
    where: {
      kind,
      ...(opts.parentId ? { parentId: opts.parentId } : {}),
      OR: [{ isActive: true }, ...(ids.length ? [{ id: { in: ids } }] : [])],
    },
    orderBy: orderFor(kind),
  });
  return rows.map((r) => ({ value: r.id, label: r.name, isActive: r.isActive, parentId: r.parentId }));
}

/** Throws a field error unless `id` is an item of `kind` (guards FK columns of other modules). */
export async function assertVocabularyItem(
  kind: PersonVocabularyKey,
  id: string | null | undefined,
  field: string,
) {
  if (!id) return;
  const row = await db.personVocabularyItem.findUnique({ where: { id }, select: { kind: true } });
  if (!row || row.kind !== kind) {
    throw badRequest("مقدار انتخاب‌شده معتبر نیست", { [field]: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
}
