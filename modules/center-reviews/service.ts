import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { round, toPersianDigits } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { respondentOf, type Respondent } from "@/modules/assessment-centers/kinds";
import { reviewTotals } from "./quality";
import type { CriterionAverage, ReviewDto, ReviewValues } from "./schema";

registerTableLabels({
  center_reviews: "فرم‌های کیفیت کانون",
  center_review_scores: "نمره‌های معیار کیفیت",
  center_review_tool_issues: "نارسایی‌های ابزار",
});

const person = { select: { firstName: true, lastName: true } } as const;
const include = {
  assessor: person,
  candidate: { select: { person } },
  scores: { include: { criterion: { select: { title: true, maxScore: true, sortOrder: true } } } },
  toolIssues: { orderBy: { sortOrder: "asc" }, include: { tool: { select: { name: true } } } },
} as const;
type Row = Prisma.CenterReviewGetPayload<{ include: typeof include }>;

function toDto(r: Row): ReviewDto {
  const scores = [...r.scores]
    .sort((a, b) => a.criterion.sortOrder - b.criterion.sortOrder)
    .map((s) => ({
      criterionId: s.criterionId,
      title: s.criterion.title,
      score: s.score,
      maxScore: s.criterion.maxScore,
    }));
  const type = respondentOf(r.respondentType).value as Respondent;
  const respondent =
    type === "assessor" && r.assessor
      ? fullName(r.assessor)
      : type === "candidate" && r.candidate
        ? fullName(r.candidate.person)
        : (r.respondentName ?? "—");
  return {
    id: r.id,
    centerId: r.centerId,
    respondentType: type,
    respondentTypeLabel: respondentOf(type).label,
    respondent,
    assessorId: r.assessorId,
    candidateId: r.candidateId,
    respondentName: r.respondentName,
    reviewedAt: isoDate(r.reviewedAt)!,
    comment: r.comment,
    scores,
    ...reviewTotals(scores),
    toolIssues: r.toolIssues.map((t) => ({
      toolId: t.toolId,
      toolName: t.tool?.name ?? null,
      description: t.description,
    })),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getReviewDto(id: string) {
  const r = await db.centerReview.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

/**
 * Respondent belongs to the centre (assessor on its team, candidate nominated to it); scores
 * only for active criteria meant for this respondent type and within each maximum; tools of
 * issues exist. Unanswered criteria are skipped; at least one must be answered.
 */
async function rows(d: ReviewValues) {
  const center = await db.assessmentCenter.findUnique({
    where: { id: d.centerId },
    select: { team: { select: { assessorId: true } }, candidates: { select: { id: true } } },
  });
  if (!center) throw badRequest("کانون معتبر نیست", { centerId: "کانون یافت نشد" });
  const assessorId = d.respondentType === "assessor" ? d.assessorId : null;
  const candidateId = d.respondentType === "candidate" ? d.candidateId : null;
  if (assessorId && !center.team.some((t) => t.assessorId === assessorId)) {
    throw badRequest("این ارزیاب عضو تیم کانون نیست", { assessorId: "عضو تیم این کانون نیست" });
  }
  if (candidateId && !center.candidates.some((c) => c.id === candidateId)) {
    throw badRequest("این فرد شرکت‌کننده‌ی کانون نیست", { candidateId: "شرکت‌کننده‌ی این کانون نیست" });
  }
  const criteria = await db.centerReviewCriterion.findMany({
    where: { id: { in: d.scores.map((s) => s.criterionId) } },
    select: { id: true, title: true, maxScore: true, respondents: true },
  });
  const scores: { criterionId: string; score: number }[] = [];
  d.scores.forEach((s, i) => {
    const c = criteria.find((x) => x.id === s.criterionId);
    if (s.score === null || !c) return;
    if (c.respondents.length && !c.respondents.includes(d.respondentType)) return;
    if (s.score > c.maxScore) {
      throw badRequest(`نمره‌ی «${c.title}» حداکثر ${toPersianDigits(c.maxScore)} است`, {
        [`scores.${i}.score`]: `حداکثر ${toPersianDigits(c.maxScore)}`,
      });
    }
    scores.push({ criterionId: c.id, score: s.score });
  });
  if (!scores.length) throw badRequest("دست‌کم به یک معیار نمره بدهید");
  const toolIds = d.toolIssues.map((t) => t.toolId).filter((x): x is string => !!x);
  if ((await db.assessmentTool.count({ where: { id: { in: toolIds } } })) !== new Set(toolIds).size) {
    throw badRequest("ابزار انتخاب‌شده معتبر نیست");
  }
  return {
    data: {
      centerId: d.centerId,
      respondentType: d.respondentType,
      assessorId,
      candidateId,
      respondentName: d.respondentType === "observer" ? d.respondentName?.trim() || null : null,
      reviewedAt: d.reviewedAt,
      comment: d.comment?.trim() || null,
    },
    scores: { create: scores },
    toolIssues: {
      create: d.toolIssues.map((t, i) => ({
        toolId: t.toolId,
        description: t.description.trim(),
        sortOrder: i + 1,
      })),
    },
  };
}

export const reviewService: CrudService<ReviewValues, ReviewValues, ReviewDto> = {
  /** `?centerId=` filters (the centre page). */
  async list(_user, query) {
    const centerId = query.get("centerId");
    const r = await db.centerReview.findMany({
      where: centerId ? { centerId } : {},
      include,
      orderBy: [{ reviewedAt: "desc" }, { createdAt: "desc" }],
    });
    return r.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getReviewDto(id);
  },

  async create(_user, values) {
    const { data, scores, toolIssues } = await rows(values);
    const r = await db.centerReview.create({ data: { ...data, scores, toolIssues } });
    return (await getReviewDto(r.id))!;
  },

  async update(_user, id, values) {
    const cur = await db.centerReview.findUnique({ where: { id }, select: { centerId: true } });
    if (!cur) throw notFound();
    if (cur.centerId !== values.centerId) throw badRequest("کانون فرم قابل تغییر نیست");
    const { data, scores, toolIssues } = await rows(values);
    await db.centerReview.update({
      where: { id },
      data: { ...data, scores: { deleteMany: {}, ...scores }, toolIssues: { deleteMany: {}, ...toolIssues } },
    });
    return (await getReviewDto(id))!;
  },

  async remove(_user, id) {
    await db.centerReview.delete({ where: { id } });
  },
};

/** Average of each criterion over a centre's reviews, as % of its maximum. */
export function criterionAverages(reviews: ReviewDto[]): CriterionAverage[] {
  const acc = new Map<string, { title: string; n: number; sum: number }>();
  for (const r of reviews) {
    for (const s of r.scores) {
      const a = acc.get(s.criterionId) ?? { title: s.title, n: 0, sum: 0 };
      a.n += 1;
      a.sum += (s.score / s.maxScore) * 100;
      acc.set(s.criterionId, a);
    }
  }
  return [...acc].map(([criterionId, a]) => ({
    criterionId,
    title: a.title,
    answers: a.n,
    percent: round(a.sum / a.n, 1),
  }));
}
