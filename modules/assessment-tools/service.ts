import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import {
  toolDifficultyOf,
  toolFormatOf,
  toolMethodOf,
  type ToolDifficulty,
  type ToolFormat,
  type ToolMethod,
} from "@/modules/assessment-centers/kinds";
import type { AssessmentToolDto, AssessmentToolValues } from "./schema";

registerTableLabels({
  assessment_tools: "بانک ابزار و تمرین",
  assessment_tool_competencies: "شایستگی‌های ابزار",
});

const include = {
  competencies: {
    select: { competency: { select: { id: true, name: true } } },
    orderBy: { competency: { sortOrder: "asc" } },
  },
  _count: { select: { exercises: true, issues: true } },
} as const;
type Row = Prisma.AssessmentToolGetPayload<{ include: typeof include }>;

const ORDER: Prisma.AssessmentToolOrderByWithRelationInput[] = [{ sortOrder: "asc" }, { name: "asc" }];

const toDto = (r: Row): AssessmentToolDto => ({
  id: r.id,
  name: r.name,
  method: toolMethodOf(r.method).value as ToolMethod,
  methodLabel: toolMethodOf(r.method).label,
  format: toolFormatOf(r.format).value as ToolFormat,
  formatLabel: toolFormatOf(r.format).label,
  difficulty: toolDifficultyOf(r.difficulty).value as ToolDifficulty,
  difficultyLabel: toolDifficultyOf(r.difficulty).label,
  durationMinutes: r.durationMinutes,
  description: r.description,
  competencies: r.competencies.map((c) => c.competency),
  stats: { centers: r._count.exercises, issues: r._count.issues },
  sortOrder: r.sortOrder,
  isActive: r.isActive,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

const toData = (d: AssessmentToolValues) => ({
  name: normalizeTitle(d.name),
  method: d.method,
  format: d.format,
  difficulty: d.difficulty,
  durationMinutes: d.durationMinutes,
  description: d.description?.trim() || null,
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

async function validate(name: string, competencyIds: string[], exceptId?: string) {
  const others = await db.assessmentTool.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    name,
    `ابزار «${name}» قبلاً ثبت شده است`,
  );
  if ((await db.competency.count({ where: { id: { in: competencyIds } } })) !== competencyIds.length) {
    throw badRequest("شایستگی انتخاب‌شده معتبر نیست", { competencyIds: "گزینه‌ی نامعتبر" });
  }
}

const getDto = async (id: string) => {
  const r = await db.assessmentTool.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

const links = (ids: string[]) => ({ create: [...new Set(ids)].map((competencyId) => ({ competencyId })) });

export const assessmentToolService: CrudService<
  AssessmentToolValues,
  AssessmentToolValues,
  AssessmentToolDto
> = {
  /** `?active=1` limits to active tools; `?method=` filters. */
  async list(_user, query) {
    const method = query.get("method");
    const rows = await db.assessmentTool.findMany({
      where: { ...(query.get("active") === "1" ? { isActive: true } : {}), ...(method ? { method } : {}) },
      include,
      orderBy: ORDER,
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(_user, values) {
    const data = toData(values);
    await validate(data.name, values.competencyIds);
    const r = await db.assessmentTool.create({
      data: { ...data, competencies: links(values.competencyIds) },
    });
    return (await getDto(r.id))!;
  },

  async update(_user, id, values) {
    if (!(await db.assessmentTool.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const data = toData(values);
    await validate(data.name, values.competencyIds, id);
    await db.assessmentTool.update({
      where: { id },
      data: { ...data, competencies: { deleteMany: {}, ...links(values.competencyIds) } },
    });
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    // Centre exercises and review issues reference tools with Restrict → Persian 409.
    await db.assessmentTool.delete({ where: { id } });
  },
};

/** Active tools (plus `keepIds`) with their default competencies, for the exercises form. */
export async function toolOptions(keepIds: string[] = []) {
  const rows = await db.assessmentTool.findMany({
    where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
    include: { competencies: { select: { competencyId: true } } },
    orderBy: ORDER,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${r.name} — ${toolMethodOf(r.method).label}${r.isActive ? "" : " (غیرفعال)"}`,
    competencyIds: r.competencies.map((c) => c.competencyId),
  }));
}

/** Active competencies (plus `keepIds`) as «نام» options. */
export async function competencyOptions(keepIds: string[] = []): Promise<SelectOption[]> {
  const rows = await db.competency.findMany({
    where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
    select: { id: true, name: true, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (غیرفعال)` }));
}
