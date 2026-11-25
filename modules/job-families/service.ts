import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import type { SelectOption } from "@/components/ui/select";
import type { JobFamilyDto, JobFamilyValues } from "./schema";

registerTableLabels({ job_families: "گروه‌های شغلی" });

const ORDER = [{ sortOrder: "asc" }, { name: "asc" }] as const;
const include = { _count: { select: { titles: true } } } as const;

type Row = Prisma.JobFamilyGetPayload<{ include: typeof include }>;

const toDto = (r: Row): JobFamilyDto => ({
  id: r.id,
  name: r.name,
  description: r.description,
  titleCount: r._count.titles,
  sortOrder: r.sortOrder,
  isActive: r.isActive,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

async function assertUnique(name: string, exceptId?: string) {
  const others = await db.jobFamily.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    name,
    `گروه شغلی «${name}» قبلاً ثبت شده است`,
  );
}

const toData = (d: JobFamilyValues) => ({ ...d, name: normalizeTitle(d.name) });

export const jobFamilyService: CrudService<JobFamilyValues, JobFamilyValues, JobFamilyDto> = {
  async list() {
    return (await db.jobFamily.findMany({ include, orderBy: [...ORDER] })).map(toDto);
  },
  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = await db.jobFamily.findUnique({ where: { id }, include });
    return r ? toDto(r) : null;
  },
  async create(_user, data) {
    const values = toData(data);
    await assertUnique(values.name);
    return toDto(await db.jobFamily.create({ data: values, include }));
  },
  async update(_user, id, data) {
    if (!(await db.jobFamily.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    await assertUnique(values.name, id);
    return toDto(await db.jobFamily.update({ where: { id }, data: values, include }));
  },
  async remove(_user, id) {
    // Titles reference families with onDelete: Restrict → Persian 409 via toAppError.
    await db.jobFamily.delete({ where: { id } });
  },
};

/** Active families (+ the record's current one(s)) for pick-lists. */
export async function jobFamilyOptions(keep?: string | null | string[]): Promise<SelectOption[]> {
  const keepIds = (Array.isArray(keep) ? keep : [keep]).filter((v): v is string => !!v);
  const rows = await db.jobFamily.findMany({
    where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
    orderBy: [...ORDER],
  });
  return rows.map((r) => ({ value: r.id, label: r.isActive ? r.name : `${r.name} (غیرفعال)` }));
}

export async function assertJobFamily(id: string) {
  if (!(await db.jobFamily.findUnique({ where: { id }, select: { id: true } }))) {
    throw badRequest("گروه شغلی معتبر نیست", { familyId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
}
