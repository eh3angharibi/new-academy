import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { isoDate } from "@/lib/date-fa";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import {
  competencyCategoryOf,
  scoringModeOf,
  type CompetencyCategory,
  type ScoringMode,
} from "@/modules/competencies/categories";
import { kindsFor } from "@/modules/entry-paths/kinds";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { levelFor } from "@/modules/rating-scales/levels";
import { defaultScale } from "@/modules/rating-scales/service";
import { modelStatusOf, type ModelStatus } from "./rules";
import type { CompetencyModelDto, CompetencyModelValues } from "./schema";

registerTableLabels({
  competency_models: "مدل‌های شایستگی",
  competency_model_items: "شایستگی‌های مدل",
});

export const modelInclude = {
  family: { select: { id: true, name: true } },
  entryPath: { select: { id: true, name: true } },
  items: {
    orderBy: { sortOrder: "asc" },
    include: { competency: { include: { scale: { include: { levels: true } } } } },
  },
} as const;
export type ModelRow = Prisma.CompetencyModelGetPayload<{ include: typeof modelInclude }>;
type Fallback = Awaited<ReturnType<typeof defaultScale>>;

export const MODEL_ORDER: Prisma.CompetencyModelOrderByWithRelationInput[] = [
  { name: "asc" },
  { version: "desc" },
];

export const scopeLevels = (levels: number[]) => [...new Set(levels)].sort();

function toDto(
  r: ModelRow,
  fallback: Fallback,
  versions: CompetencyModelDto["versions"],
): CompetencyModelDto {
  return {
    id: r.id,
    lineageId: r.lineageId,
    version: r.version,
    name: r.name,
    family: r.family,
    levels: scopeLevels(r.levels),
    levelLabels: scopeLevels(r.levels).map(managementLevelLabel),
    entryPath: r.entryPath,
    status: modelStatusOf(r.status).value,
    statusLabel: modelStatusOf(r.status).label,
    approvedAt: isoDate(r.approvedAt),
    approvalRef: r.approvalRef,
    description: r.description,
    items: r.items.map((it) => {
      const c = it.competency;
      const scale = c.scale ?? fallback;
      return {
        competencyId: c.id,
        name: c.name,
        code: c.code,
        category: competencyCategoryOf(c.category).value as CompetencyCategory,
        categoryLabel: competencyCategoryOf(c.category).label,
        scoring: scoringModeOf(c.scoring).value as ScoringMode,
        scoringLabel: scoringModeOf(c.scoring).label,
        expectedScore: it.expectedScore,
        expectedLevel: levelFor(scale?.levels ?? [], it.expectedScore)?.title ?? null,
        weight: it.weight,
        isRequired: it.isRequired,
        isActive: c.isActive,
      };
    }),
    versions,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

/** DTOs with each row's version list (one query for all lineages). */
export async function toDtos(rows: ModelRow[]): Promise<CompetencyModelDto[]> {
  const [fallback, siblings] = await Promise.all([
    defaultScale(),
    db.competencyModel.findMany({
      where: { lineageId: { in: [...new Set(rows.map((r) => r.lineageId))] } },
      select: { id: true, lineageId: true, version: true, status: true },
      orderBy: { version: "desc" },
    }),
  ]);
  return rows.map((r) =>
    toDto(
      r,
      fallback,
      siblings
        .filter((s) => s.lineageId === r.lineageId)
        .map((s) => ({ id: s.id, version: s.version, status: s.status as ModelStatus })),
    ),
  );
}

export async function getModelDto(id: string) {
  const r = await db.competencyModel.findUnique({ where: { id }, include: modelInclude });
  return r ? (await toDtos([r]))[0]! : null;
}

/**
 * Checks references and targets: the family exists; the entry path leads to assessment and its
 * target families/levels include the model's (D-716); every competency exists and is active
 * unless it is already in this model; scored competencies need an expected score.
 */
async function validate(d: CompetencyModelValues, keepCompetencyIds: string[] = []) {
  if (d.familyId && !(await db.jobFamily.findUnique({ where: { id: d.familyId }, select: { id: true } }))) {
    throw badRequest("گروه شغلی معتبر نیست", { familyId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
  if (d.entryPathId) {
    const p = await db.assignmentEntryPath.findUnique({
      where: { id: d.entryPathId },
      select: { name: true, kind: true, levels: true, families: { select: { jobFamilyId: true } } },
    });
    if (!p || !kindsFor("assessment").includes(p.kind as never)) {
      throw badRequest("نحوه‌ی ورود معتبر نیست", {
        entryPathId: "فقط نحوه‌های ورودی که به کانون ارزیابی می‌رسند",
      });
    }
    const families = p.families.map((f) => f.jobFamilyId);
    if (d.familyId && families.length && !families.includes(d.familyId)) {
      throw badRequest(`گروه شغلی این مدل جزو گروه‌های هدف «${p.name}» نیست`, {
        familyId: "خارج از گروه‌های هدف نحوه‌ی ورود",
      });
    }
    if (p.levels.length && d.levels.some((l) => !p.levels.includes(l))) {
      throw badRequest(`سطوح این مدل خارج از سطوح هدف «${p.name}» است`, {
        levels: "خارج از سطوح هدف نحوه‌ی ورود",
      });
    }
  }
  const ids = d.items.map((i) => i.competencyId);
  const comps = await db.competency.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, scoring: true, isActive: true },
  });
  d.items.forEach((it, i) => {
    const c = comps.find((x) => x.id === it.competencyId);
    if (!c || (!c.isActive && !keepCompetencyIds.includes(c.id))) {
      throw badRequest("شایستگی انتخاب‌شده معتبر یا فعال نیست", {
        [`items.${i}.competencyId`]: "شایستگی معتبر یا فعال نیست",
      });
    }
    if (c.scoring === "scored" && it.expectedScore === null) {
      throw badRequest(`نمره‌ی مورد انتظار «${c.name}» را وارد کنید`, {
        [`items.${i}.expectedScore`]: "برای شایستگی نمره‌دار لازم است",
      });
    }
  });
  return comps;
}

/** Row data; gate/descriptive competencies carry no expected score. */
async function rows(d: CompetencyModelValues, keep: string[] = []) {
  const comps = await validate(d, keep);
  const scored = new Set(comps.filter((c) => c.scoring === "scored").map((c) => c.id));
  return {
    data: {
      name: normalizeTitle(d.name),
      familyId: d.familyId,
      levels: scopeLevels(d.levels),
      entryPathId: d.entryPathId,
      description: d.description?.trim() || null,
    },
    items: d.items.map((it, i) => ({
      competencyId: it.competencyId,
      expectedScore: scored.has(it.competencyId) ? it.expectedScore : null,
      weight: it.weight,
      isRequired: it.isRequired,
      sortOrder: i + 1,
    })),
  };
}

async function draftOr409(id: string) {
  const m = await db.competencyModel.findUnique({
    where: { id },
    select: { status: true, items: { select: { competencyId: true } } },
  });
  if (!m) throw notFound();
  if (m.status !== "draft") {
    throw conflict("فقط پیش‌نویس قابل ویرایش یا حذف است؛ برای تغییر مدل تأییدشده نسخه‌ی جدید بسازید");
  }
  return m;
}

export const competencyModelService: CrudService<
  CompetencyModelValues,
  CompetencyModelValues,
  CompetencyModelDto
> = {
  /** `?status=` filters; `?familyId=` and `?entryPathId=` narrow. */
  async list(_user, query) {
    const status = query.get("status");
    const familyId = query.get("familyId");
    const entryPathId = query.get("entryPathId");
    const r = await db.competencyModel.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(familyId ? { familyId } : {}),
        ...(entryPathId ? { entryPathId } : {}),
      },
      include: modelInclude,
      orderBy: MODEL_ORDER,
    });
    return toDtos(r);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getModelDto(id);
  },

  /** A new model starts as draft version 1 of its own lineage. */
  async create(_user, values) {
    const { data, items } = await rows(values);
    const id = crypto.randomUUID();
    await db.competencyModel.create({ data: { id, lineageId: id, ...data, items: { create: items } } });
    return (await getModelDto(id))!;
  },

  async update(_user, id, values) {
    const before = await draftOr409(id);
    const { data, items } = await rows(
      values,
      before.items.map((i) => i.competencyId),
    );
    await db.competencyModel.update({
      where: { id },
      data: { ...data, items: { deleteMany: {}, create: items } },
    });
    return (await getModelDto(id))!;
  },

  async remove(_user, id) {
    await draftOr409(id);
    await db.competencyModel.delete({ where: { id } });
  },
};
