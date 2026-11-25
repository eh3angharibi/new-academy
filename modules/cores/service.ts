import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertJobFamily } from "@/modules/job-families/service";
import { coreLevelLabel, defaultCoreTitle } from "./kinds";
import { syncCoreFamily } from "./membership";
import type { CoreDto, CoreValues } from "./schema";

registerTableLabels({
  expert_cores: "هسته‌های تخصصی",
  core_memberships: "اعضای هسته",
  core_programs: "برنامه‌های هسته",
  core_program_attendees: "حضور در برنامه‌های هسته",
  core_proposals: "پیشنهادهای هسته",
});

const include = {
  family: { select: { id: true, name: true } },
  _count: {
    select: {
      memberships: { where: { status: "active" } },
      programs: { where: { status: "held" } },
      proposals: { where: { status: "approved" } },
    },
  },
} as const;
type Row = Prisma.ExpertCoreGetPayload<{ include: typeof include }>;

const toDto = (r: Row): CoreDto => ({
  id: r.id,
  family: r.family,
  level: r.level,
  levelLabel: coreLevelLabel(r.level),
  title: r.title,
  secretary: r.secretary,
  description: r.description,
  isActive: r.isActive,
  stats: {
    members: r._count.memberships,
    programsHeld: r._count.programs,
    proposalsApproved: r._count.proposals,
  },
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

async function toData(d: CoreValues, exceptId?: string) {
  await assertJobFamily(d.familyId);
  const twin = await db.expertCore.findFirst({
    where: { familyId: d.familyId, level: d.level, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { title: true },
  });
  if (twin) throw conflict(`برای این گروه و سطح هسته‌ی «${twin.title}» وجود دارد`, { level: "تکراری" });
  const family = await db.jobFamily.findUniqueOrThrow({ where: { id: d.familyId }, select: { name: true } });
  return {
    familyId: d.familyId,
    level: d.level,
    title: normalizeTitle(d.title ?? defaultCoreTitle(family.name, d.level)),
    secretary: d.secretary,
    description: d.description,
    isActive: d.isActive,
  };
}

const getDto = async (id: string) => {
  const r = await db.expertCore.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

export const coreService: CrudService<CoreValues, CoreValues, CoreDto> = {
  async list() {
    const rows = await db.expertCore.findMany({
      include,
      orderBy: [{ family: { sortOrder: "asc" } }, { family: { name: "asc" } }, { level: "asc" }],
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return /^[0-9a-f-]{36}$/i.test(id) ? getDto(id) : null;
  },
  async create(_user, values) {
    const r = await db.expertCore.create({ data: await toData(values) });
    await syncCoreFamily(r.id);
    return (await getDto(r.id))!;
  },
  async update(_user, id, values) {
    const before = await db.expertCore.findUnique({ where: { id }, select: { familyId: true } });
    if (!before) throw notFound();
    if (before.familyId !== values.familyId && (await db.coreMembership.count({ where: { coreId: id } }))) {
      throw conflict("گروه شغلی هسته‌ای که عضو دارد عوض نمی‌شود", { familyId: "ثابت" });
    }
    await db.expertCore.update({ where: { id }, data: await toData(values, id) });
    await syncCoreFamily(id);
    return (await getDto(id))!;
  },
  async remove(_user, id) {
    // Programs and proposals reference the core with Restrict → Persian 409; memberships cascade.
    await db.expertCore.delete({ where: { id } });
  },
};

export async function coreOptions(): Promise<SelectOption[]> {
  const rows = await db.expertCore.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } });
  return rows.map((r) => ({ value: r.id, label: r.title }));
}
