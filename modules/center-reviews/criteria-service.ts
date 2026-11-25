import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, toPersianDigits } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { respondentOf, type Respondent } from "@/modules/assessment-centers/kinds";
import type { CriterionDto, CriterionValues } from "./schema";

registerTableLabels({ center_review_criteria: "معیارهای کیفیت کانون" });

const include = { _count: { select: { scores: true } } } as const;
type Row = Prisma.CenterReviewCriterionGetPayload<{ include: typeof include }>;

export const CRITERIA_ORDER: Prisma.CenterReviewCriterionOrderByWithRelationInput[] = [
  { sortOrder: "asc" },
  { title: "asc" },
];

const toDto = (r: Row): CriterionDto => {
  const respondents = r.respondents.map((x) => respondentOf(x).value as Respondent);
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    maxScore: r.maxScore,
    respondents,
    respondentLabels: respondents.map((x) => respondentOf(x).label),
    answers: r._count.scores,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
};

const toData = (d: CriterionValues) => ({
  title: normalizeTitle(d.title),
  description: d.description?.trim() || null,
  maxScore: d.maxScore,
  respondents: [...new Set(d.respondents)],
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

async function assertUnique(title: string, exceptId?: string) {
  const others = await db.centerReviewCriterion.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { title: true },
  });
  assertDistinctName(
    others.map((o) => o.title),
    title,
    `معیار «${title}» قبلاً ثبت شده است`,
    "title",
  );
}

const getDto = async (id: string) => {
  const r = await db.centerReviewCriterion.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

export const criterionService: CrudService<CriterionValues, CriterionValues, CriterionDto> = {
  async list(_user, query) {
    const rows = await db.centerReviewCriterion.findMany({
      where: query.get("active") === "1" ? { isActive: true } : {},
      include,
      orderBy: CRITERIA_ORDER,
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(_user, values) {
    const data = toData(values);
    await assertUnique(data.title);
    const r = await db.centerReviewCriterion.create({ data });
    return (await getDto(r.id))!;
  },

  /** The maximum of a criterion that already has answers is fixed (old percentages would shift). */
  async update(_user, id, values) {
    const before = await db.centerReviewCriterion.findUnique({ where: { id }, include });
    if (!before) throw notFound();
    const data = toData(values);
    await assertUnique(data.title, id);
    if (before._count.scores && before.maxScore !== data.maxScore) {
      throw conflict(
        `به این معیار ${toPersianDigits(before._count.scores)} پاسخ داده شده؛ سقف نمره قابل تغییر نیست، معیار جدید بسازید`,
        { maxScore: "پس از ثبت پاسخ قابل تغییر نیست" },
      );
    }
    await db.centerReviewCriterion.update({ where: { id }, data });
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    // Answered criteria are referenced with Restrict: deactivate instead (Persian 409).
    await db.centerReviewCriterion.delete({ where: { id } });
  },
};
