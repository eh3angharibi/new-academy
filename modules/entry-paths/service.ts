import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { isoDate } from "@/lib/date-fa";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, toPersianDigits } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { type EntryKind, type EntryPurpose, entryKindOf, entryStatusOf, kindsFor } from "./kinds";
import type { EntryPathDto, EntryPathOption, EntryPathStats, EntryPathValues } from "./schema";

registerTableLabels({
  assignment_entry_paths: "نحوه‌های ورود به مرکز",
  entry_path_job_families: "گروه‌های شغلی هدف نحوه‌ی ورود",
});

const include = {
  families: {
    select: { jobFamily: { select: { id: true, name: true } } },
    orderBy: { jobFamily: { sortOrder: "asc" } },
  },
} as const;
type Row = Prisma.AssignmentEntryPathGetPayload<{ include: typeof include }>;

const ORDER: Prisma.AssignmentEntryPathOrderByWithRelationInput[] = [
  { sortOrder: "asc" },
  { startDate: { sort: "desc", nulls: "last" } },
  { name: "asc" },
];

const EMPTY: EntryPathStats = { assignments: 0, people: 0, byFamily: [] };

/** Who came in through each path (or the given ones): counts and job family × level breakdown. */
async function pathStats(ids?: string[]): Promise<Map<string, EntryPathStats>> {
  const rows = await db.personJobAssignment.findMany({
    where: { entryPathId: ids ? { in: ids } : { not: null } },
    select: {
      entryPathId: true,
      personId: true,
      workPost: {
        select: { jobTitle: { select: { level: true, family: { select: { id: true, name: true } } } } },
      },
    },
  });
  const acc = new Map<string, { n: number; people: Set<string>; cells: Map<string, Set<string>> }>();
  const cellInfo = new Map<string, { familyId: string; familyName: string; level: number }>();
  for (const r of rows) {
    const id = r.entryPathId!;
    const a = acc.get(id) ?? { n: 0, people: new Set(), cells: new Map() };
    acc.set(id, a);
    a.n += 1;
    a.people.add(r.personId);
    const t = r.workPost.jobTitle;
    const key = `${t.family.id}:${t.level}`;
    cellInfo.set(key, { familyId: t.family.id, familyName: t.family.name, level: t.level });
    if (!a.cells.has(key)) a.cells.set(key, new Set());
    a.cells.get(key)!.add(r.personId);
  }
  return new Map(
    [...acc].map(([id, a]) => [
      id,
      {
        assignments: a.n,
        people: a.people.size,
        byFamily: [...a.cells]
          .map(([key, people]) => {
            const c = cellInfo.get(key)!;
            return { ...c, levelLabel: managementLevelLabel(c.level), people: people.size };
          })
          .sort((x, y) => x.familyName.localeCompare(y.familyName, "fa") || x.level - y.level),
      },
    ]),
  );
}

function toDto(r: Row, stats?: EntryPathStats): EntryPathDto {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    kind: r.kind as EntryKind,
    kindLabel: entryKindOf(r.kind).label,
    status: entryStatusOf(r.status).value,
    statusLabel: entryStatusOf(r.status).label,
    startDate: isoDate(r.startDate),
    endDate: isoDate(r.endDate),
    description: r.description,
    families: r.families.map((f) => f.jobFamily),
    levels: [...r.levels].sort(),
    levelLabels: [...r.levels].sort().map(managementLevelLabel),
    stats: stats ?? EMPTY,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const toData = (d: EntryPathValues) => ({
  name: normalizeTitle(d.name),
  code: d.code ? normalizeTitle(d.code) : null,
  kind: d.kind,
  status: d.status,
  startDate: d.startDate,
  endDate: d.endDate,
  description: d.description?.trim() || null,
  levels: [...new Set(d.levels)],
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

/** True when a seat of `family` × `level` is inside the path's targets (empty target = all). */
const fits = (p: { familyIds: string[]; levels: number[] }, familyId: string, level: number) =>
  (!p.familyIds.length || p.familyIds.includes(familyId)) && (!p.levels.length || p.levels.includes(level));

async function validate(d: ReturnType<typeof toData>, familyIds: string[], exceptId?: string) {
  const others = await db.assignmentEntryPath.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true, code: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    d.name,
    `نحوه‌ی ورود «${d.name}» قبلاً ثبت شده است`,
  );
  if (d.code) {
    assertDistinctName(
      others.flatMap((o) => (o.code ? [o.code] : [])),
      d.code,
      `کد «${d.code}» برای نحوه‌ی ورود دیگری ثبت شده است`,
      "code",
    );
  }
  if ((await db.jobFamily.count({ where: { id: { in: familyIds } } })) !== familyIds.length) {
    throw badRequest("گروه شغلی انتخاب‌شده معتبر نیست", { familyIds: "گروه شغلی معتبر نیست" });
  }
  if (!exceptId) return;
  // Narrowing the targets must not orphan assignments already recorded through this path.
  const used = await db.personJobAssignment.findMany({
    where: { entryPathId: exceptId },
    select: { workPost: { select: { jobTitle: { select: { level: true, familyId: true } } } } },
  });
  const outside = used.filter(
    (u) => !fits({ familyIds, levels: d.levels }, u.workPost.jobTitle.familyId, u.workPost.jobTitle.level),
  );
  if (outside.length) {
    throw conflict(
      `${toPersianDigits(outside.length)} انتصاب ثبت‌شده با این نحوه‌ی ورود در گروه شغلی یا سطحی خارج از هدف جدید است؛ ابتدا آن انتصاب‌ها را اصلاح کنید`,
      { familyIds: "انتصاب‌های ثبت‌شده خارج از این هدف قرار می‌گیرند" },
    );
  }
}

async function getDto(id: string) {
  const r = await db.assignmentEntryPath.findUnique({ where: { id }, include });
  return r ? toDto(r, (await pathStats([id])).get(id)) : null;
}

export const entryPathService: CrudService<EntryPathValues, EntryPathValues, EntryPathDto> = {
  /** `?active=1` limits to active items; `?kind=` and `?status=` filter. */
  async list(_user, query) {
    const kind = query.get("kind");
    const status = query.get("status");
    const [rows, stats] = await Promise.all([
      db.assignmentEntryPath.findMany({
        where: {
          ...(query.get("active") === "1" ? { isActive: true } : {}),
          ...(kind ? { kind } : {}),
          ...(status ? { status } : {}),
        },
        include,
        orderBy: ORDER,
      }),
      pathStats(),
    ]);
    return rows.map((r) => toDto(r, stats.get(r.id)));
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(_user, data) {
    const values = toData(data);
    const familyIds = [...new Set(data.familyIds)];
    await validate(values, familyIds);
    const row = await db.assignmentEntryPath.create({
      data: { ...values, families: { create: familyIds.map((jobFamilyId) => ({ jobFamilyId })) } },
    });
    return (await getDto(row.id))!;
  },

  async update(_user, id, data) {
    if (!(await db.assignmentEntryPath.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    const familyIds = [...new Set(data.familyIds)];
    await validate(values, familyIds, id);
    await db.assignmentEntryPath.update({
      where: { id },
      data: {
        ...values,
        families: { deleteMany: {}, create: familyIds.map((jobFamilyId) => ({ jobFamilyId })) },
      },
    });
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    // Assignments (and later competencies, tools, participants) reference paths with
    // onDelete: Restrict; toAppError maps the FK violation to a Persian 409.
    await db.assignmentEntryPath.delete({ where: { id } });
  },
};

/**
 * Pick-list options for later modules, labelled «نام — نوع». Inactive items are hidden from new
 * selections but `keepIds` (the record's current values) are always included; `purpose` keeps
 * only the kinds that lead to assessment or learning.
 */
export async function entryPathOptions(
  keepIds: (string | null | undefined)[] = [],
  purpose?: EntryPurpose,
): Promise<EntryPathOption[]> {
  const ids = keepIds.filter((v): v is string => !!v);
  const rows = await db.assignmentEntryPath.findMany({
    where: {
      OR: [
        { isActive: true, ...(purpose ? { kind: { in: kindsFor(purpose) } } : {}) },
        ...(ids.length ? [{ id: { in: ids } }] : []),
      ],
    },
    include: { families: { select: { jobFamilyId: true } } },
    orderBy: ORDER,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${r.name} — ${entryKindOf(r.kind).label}${r.status === "closed" ? " (بسته‌شده)" : ""}${r.isActive ? "" : " (غیرفعال)"}`,
    isActive: r.isActive,
    kind: r.kind as EntryKind,
    familyIds: r.families.map((f) => f.jobFamilyId),
    levels: r.levels,
  }));
}

/**
 * Throws a field error unless `id` is an existing entry path and, when `seat` is given, the
 * seat's job family and level are inside the path's targets (guards FK columns of other modules).
 */
export async function assertEntryPath(
  id: string | null | undefined,
  field: string,
  seat?: { familyId: string; level: number },
) {
  if (!id) return;
  const p = await db.assignmentEntryPath.findUnique({
    where: { id },
    select: { name: true, levels: true, families: { select: { jobFamilyId: true } } },
  });
  if (!p) throw badRequest("مقدار انتخاب‌شده معتبر نیست", { [field]: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  if (
    seat &&
    !fits({ familyIds: p.families.map((f) => f.jobFamilyId), levels: p.levels }, seat.familyId, seat.level)
  ) {
    throw badRequest(`نحوه‌ی ورود «${p.name}» برای گروه شغلی یا سطح این پست تعریف نشده است`, {
      [field]: "این نحوه‌ی ورود شامل گروه شغلی یا سطح این پست نیست",
    });
  }
}
