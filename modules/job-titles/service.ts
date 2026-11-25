import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { assertJobFamily } from "@/modules/job-families/service";
import { isManagerialLevel, managementLevelLabel } from "./levels";
import type { JobTitleDto, JobTitleValues } from "./schema";

registerTableLabels({ job_titles: "عناوین شغلی" });

const include = { family: { select: { name: true } } } as const;
type Row = Prisma.JobTitleGetPayload<{ include: typeof include }>;
type Stats = Map<string, { posts: number; seats: number }>;

const ORDER: Prisma.JobTitleOrderByWithRelationInput[] = [
  { family: { sortOrder: "asc" } },
  { level: "asc" },
  { sortOrder: "asc" },
  { name: "asc" },
];

async function postStats(ids?: string[]): Promise<Stats> {
  const groups = await db.workPost.groupBy({
    by: ["jobTitleId"],
    where: ids ? { jobTitleId: { in: ids } } : {},
    _count: { _all: true },
    _sum: { capacity: true },
  });
  return new Map(groups.map((g) => [g.jobTitleId, { posts: g._count._all, seats: g._sum.capacity ?? 0 }]));
}

function toDto(r: Row, stats: Stats): JobTitleDto {
  const s = stats.get(r.id);
  return {
    id: r.id,
    name: r.name,
    familyId: r.familyId,
    familyName: r.family.name,
    level: r.level,
    levelLabel: managementLevelLabel(r.level),
    managerial: isManagerialLevel(r.level),
    description: r.description,
    requirements: r.requirements,
    minExperienceYears: r.minExperienceYears,
    postCount: s?.posts ?? 0,
    seatCount: s?.seats ?? 0,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

async function validate(d: JobTitleValues, exceptId?: string) {
  await assertJobFamily(d.familyId);
  const others = await db.jobTitle.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    d.name,
    `عنوان شغلی «${d.name}» قبلاً ثبت شده است`,
  );
}

const toData = (d: JobTitleValues) => ({ ...d, name: normalizeTitle(d.name) });

export const jobTitleService: CrudService<JobTitleValues, JobTitleValues, JobTitleDto> = {
  /** `?familyId=` and `?level=` filter the list. */
  async list(_user, query) {
    const familyId = query.get("familyId");
    const level = Number(query.get("level"));
    const rows = await db.jobTitle.findMany({
      where: { ...(familyId ? { familyId } : {}), ...(level ? { level } : {}) },
      include,
      orderBy: ORDER,
    });
    const stats = await postStats();
    return rows.map((r) => toDto(r, stats));
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = await db.jobTitle.findUnique({ where: { id }, include });
    return r ? toDto(r, await postStats([id])) : null;
  },

  async create(_user, data) {
    const values = toData(data);
    await validate(values);
    return toDto(await db.jobTitle.create({ data: values, include }), new Map());
  },

  async update(_user, id, data) {
    if (!(await db.jobTitle.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    await validate(values, id);
    const r = await db.jobTitle.update({ where: { id }, data: values, include });
    return toDto(r, await postStats([id]));
  },

  async remove(_user, id) {
    // Posts reference titles with onDelete: Restrict → Persian 409 via toAppError.
    await db.jobTitle.delete({ where: { id } });
  },
};

/** Active titles (+ the record's current one), labelled «عنوان — گروه، سطح», for pick-lists. */
export async function jobTitleOptions(keepId?: string | null): Promise<SelectOption[]> {
  const rows = await db.jobTitle.findMany({
    where: { OR: [{ isActive: true }, ...(keepId ? [{ id: keepId }] : [])] },
    include,
    orderBy: ORDER,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${r.name} — ${r.family.name}، ${managementLevelLabel(r.level)}${r.isActive ? "" : " (غیرفعال)"}`,
  }));
}

export async function assertJobTitle(id: string) {
  if (!(await db.jobTitle.findUnique({ where: { id }, select: { id: true } }))) {
    throw badRequest("عنوان شغلی معتبر نیست", { jobTitleId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
}
