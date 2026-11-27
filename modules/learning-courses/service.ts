import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { assertAttachableUpload, dropUploads, toUploadDto } from "@/lib/uploads";
import {
  competencyCategoryOf,
  scoringModeOf,
  type CompetencyCategory,
  type ScoringMode,
} from "@/modules/competencies/categories";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { levelFor } from "@/modules/rating-scales/levels";
import { defaultScale } from "@/modules/rating-scales/service";
import {
  SYLLABUS_MIMES,
  criterionSourceOf,
  deliveryModeOf,
  learningTypeOf,
  weightShares,
  type CriterionSource,
  type DeliveryMode,
  type LearningType,
} from "./kinds";
import type { LearningCourseDto, LearningCourseValues } from "./schema";

registerTableLabels({
  learning_courses: "دوره‌های آموزشی",
  learning_course_competencies: "شایستگی‌های هدف دوره",
  learning_course_criteria: "معیارهای ارزشیابی دوره",
  learning_course_families: "گروه‌های شغلی مخاطب دوره",
  learning_course_links: "پیوندهای دوره",
});

export const courseInclude = {
  families: {
    select: { jobFamily: { select: { id: true, name: true } } },
    orderBy: { jobFamily: { sortOrder: "asc" } },
  },
  competencies: {
    include: { competency: { include: { scale: { include: { levels: true } } } } },
    orderBy: [
      { weight: "desc" },
      { competency: { sortOrder: "asc" } },
    ] as Prisma.LearningCourseCompetencyOrderByWithRelationInput[],
  },
  criteria: { orderBy: { sortOrder: "asc" } },
  links: { orderBy: { sortOrder: "asc" } },
  syllabusFile: true,
} as const;
type Row = Prisma.LearningCourseGetPayload<{ include: typeof courseInclude }>;
type Scale = Awaited<ReturnType<typeof defaultScale>>;

const ORDER: Prisma.LearningCourseOrderByWithRelationInput[] = [{ sortOrder: "asc" }, { title: "asc" }];

function toDto(r: Row, fallback: Scale): LearningCourseDto {
  const shares = weightShares(r.criteria.map((c) => c.weight));
  return {
    id: r.id,
    title: r.title,
    code: r.code,
    learningType: learningTypeOf(r.learningType).value as LearningType,
    learningTypeLabel: learningTypeOf(r.learningType).label,
    delivery: deliveryModeOf(r.delivery).value as DeliveryMode,
    deliveryLabel: deliveryModeOf(r.delivery).label,
    durationHours: Number(r.durationHours),
    provider: r.provider,
    instructor: r.instructor,
    description: r.description,
    syllabus: r.syllabus,
    passThreshold: r.passThreshold,
    minGap: r.minGap,
    families: r.families.map((f) => f.jobFamily),
    levels: r.levels,
    levelLabels: r.levels.map(managementLevelLabel),
    syllabusFile: r.syllabusFile ? toUploadDto(r.syllabusFile) : null,
    spotPlayerCourseId: r.spotPlayerCourseId,
    competencies: r.competencies.map(({ competency: c, targetScore, weight }) => ({
      competencyId: c.id,
      name: c.name,
      category: competencyCategoryOf(c.category).value as CompetencyCategory,
      categoryLabel: competencyCategoryOf(c.category).label,
      scoring: scoringModeOf(c.scoring).value as ScoringMode,
      targetScore,
      targetLevel: levelFor((c.scale ?? fallback)?.levels ?? [], targetScore)?.title ?? null,
      weight,
      isActive: c.isActive,
    })),
    criteria: r.criteria.map((c, i) => ({
      label: c.label,
      weight: c.weight,
      share: shares[i]!,
      source: criterionSourceOf(c.source).value as CriterionSource,
    })),
    links: r.links.map((l) => ({ title: l.title, url: l.url })),
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const toData = (d: LearningCourseValues) => ({
  title: normalizeTitle(d.title),
  code: d.code ? normalizeTitle(d.code) : null,
  learningType: d.learningType,
  delivery: d.delivery,
  durationHours: Math.round(d.durationHours * 10) / 10,
  provider: d.provider ? normalizeTitle(d.provider) : null,
  instructor: d.instructor ? normalizeTitle(d.instructor) : null,
  description: d.description?.trim() || null,
  syllabus: d.syllabus?.trim() || null,
  passThreshold: d.passThreshold,
  minGap: d.minGap,
  levels: [...new Set(d.levels)].sort(),
  syllabusFileId: d.syllabusFileId,
  spotPlayerCourseId: d.spotPlayerCourseId?.trim() || null,
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

/** Child rows; a target score only counts for scored competencies. */
async function childRows(d: LearningCourseValues) {
  const scoring = new Map(
    (
      await db.competency.findMany({
        where: { id: { in: d.competencies.map((c) => c.competencyId) } },
        select: { id: true, scoring: true },
      })
    ).map((c) => [c.id, c.scoring]),
  );
  return {
    families: { create: [...new Set(d.familyIds)].map((jobFamilyId) => ({ jobFamilyId })) },
    competencies: {
      create: d.competencies.map((c) => ({
        competencyId: c.competencyId,
        targetScore: scoring.get(c.competencyId) === "scored" ? c.targetScore : null,
        weight: c.weight,
      })),
    },
    criteria: {
      create: d.criteria.map((c, i) => ({
        label: normalizeTitle(c.label),
        weight: c.weight,
        source: c.source,
        sortOrder: i + 1,
      })),
    },
    links: {
      create: d.links.map((l, i) => ({ title: normalizeTitle(l.title), url: l.url, sortOrder: i + 1 })),
    },
  };
}

async function validate(
  actor: CurrentUser,
  d: LearningCourseValues,
  values: ReturnType<typeof toData>,
  current?: { id: string; syllabusFileId: string | null; competencyIds: string[] },
) {
  const others = await db.learningCourse.findMany({
    where: current ? { id: { not: current.id } } : {},
    select: { title: true, code: true },
  });
  assertDistinctName(
    others.map((o) => o.title),
    values.title,
    `دوره‌ی «${values.title}» قبلاً ثبت شده است`,
    "title",
  );
  if (values.code) {
    assertDistinctName(
      others.flatMap((o) => (o.code ? [o.code] : [])),
      values.code,
      `کد «${values.code}» برای دوره‌ی دیگری ثبت شده است`,
      "code",
    );
  }
  const familyIds = [...new Set(d.familyIds)];
  if (
    familyIds.length &&
    (await db.jobFamily.count({ where: { id: { in: familyIds } } })) !== familyIds.length
  ) {
    throw badRequest("گروه شغلی معتبر نیست", { familyIds: "یکی از گروه‌های انتخاب‌شده معتبر نیست" });
  }
  // A competency must exist and be active, unless the course already had it.
  const keep = new Set(current?.competencyIds ?? []);
  const found = new Map(
    (
      await db.competency.findMany({
        where: { id: { in: d.competencies.map((c) => c.competencyId) } },
        select: { id: true, isActive: true },
      })
    ).map((c) => [c.id, c.isActive]),
  );
  d.competencies.forEach((c, i) => {
    const active = found.get(c.competencyId);
    if (active === undefined || (!active && !keep.has(c.competencyId))) {
      throw badRequest("شایستگی انتخاب‌شده معتبر یا فعال نیست", {
        [`competencies.${i}.competencyId`]: "شایستگی فعالی انتخاب کنید",
      });
    }
  });
  await assertAttachableUpload(
    actor,
    values.syllabusFileId,
    SYLLABUS_MIMES,
    "syllabusFileId",
    current?.syllabusFileId,
  );
}

async function getDto(id: string) {
  const [r, fallback] = await Promise.all([
    db.learningCourse.findUnique({ where: { id }, include: courseInclude }),
    defaultScale(),
  ]);
  return r ? toDto(r, fallback) : null;
}

async function currentOf(id: string) {
  const r = await db.learningCourse.findUnique({
    where: { id },
    select: { id: true, syllabusFileId: true, competencies: { select: { competencyId: true } } },
  });
  if (!r) throw notFound();
  return {
    id: r.id,
    syllabusFileId: r.syllabusFileId,
    competencyIds: r.competencies.map((c) => c.competencyId),
  };
}

export const learningCourseService: CrudService<
  LearningCourseValues,
  LearningCourseValues,
  LearningCourseDto
> = {
  /** `?active=1` limits to active courses; `?type=` / `?delivery=` filter. */
  async list(_user, query) {
    const type = query.get("type");
    const delivery = query.get("delivery");
    const [rows, fallback] = await Promise.all([
      db.learningCourse.findMany({
        where: {
          ...(query.get("active") === "1" ? { isActive: true } : {}),
          ...(type ? { learningType: type } : {}),
          ...(delivery ? { delivery } : {}),
        },
        include: courseInclude,
        orderBy: ORDER,
      }),
      defaultScale(),
    ]);
    return rows.map((r) => toDto(r, fallback));
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(user, data) {
    const values = toData(data);
    await validate(user, data, values);
    const row = await db.learningCourse.create({ data: { ...values, ...(await childRows(data)) } });
    return (await getDto(row.id))!;
  },

  async update(user, id, data) {
    const current = await currentOf(id);
    const values = toData(data);
    await validate(user, data, values, current);
    const children = await childRows(data);
    // Children are replaced; deleting first keeps the (course, sort order) unique indexes happy.
    await db.$transaction([
      db.learningCourseFamily.deleteMany({ where: { courseId: id } }),
      db.learningCourseCompetency.deleteMany({ where: { courseId: id } }),
      db.learningCourseCriterion.deleteMany({ where: { courseId: id } }),
      db.learningCourseLink.deleteMany({ where: { courseId: id } }),
      db.learningCourse.update({ where: { id }, data: { ...values, ...children } }),
    ]);
    if (current.syllabusFileId !== values.syllabusFileId) await dropUploads([current.syllabusFileId]);
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    const current = await currentOf(id);
    // Runs (8b) will reference courses with onDelete: Restrict → Persian 409 via toAppError.
    await db.learningCourse.delete({ where: { id } });
    await dropUploads([current.syllabusFileId]);
  },
};

/** Syllabus file id of a course (null when none). */
export async function courseSyllabusId(id: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningCourse.findUnique({ where: { id }, select: { syllabusFileId: true } });
  return r?.syllabusFileId ?? null;
}
