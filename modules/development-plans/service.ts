import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/lib/access";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { conflict, notFound, registerTableLabels } from "@/lib/errors";
import { toPersianDigits } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { enrollPeople } from "@/modules/learning-runs/enrollments";
import { OPEN_RUN_STATUSES, enrollmentStatusOf } from "@/modules/learning-runs/kinds";
import { recordPersonEvent } from "@/modules/person-events/service";
import { DEFAULT_MIN_GAP } from "@/modules/learning-courses/kinds";
import { defaultScale } from "@/modules/rating-scales/service";
import {
  OPEN_PLAN_STATUSES,
  planActionOf,
  planStatusOf,
  type PlanActionType,
  type PlanStatus,
} from "./kinds";
import { qualifies, recommendCourses, recommendationReason, type GapNeed } from "./rules";
import type {
  CreatePlanItemValues,
  DevelopmentNeedsDto,
  NeedRow,
  PlanEnrollValues,
  PlanItemDto,
  PlanStatusValues,
} from "./schema";
import { syncPlanItems } from "./sync";

registerTableLabels({ development_plan_items: "برنامه‌ی توسعه‌ی فردی" });

const basisInclude = {
  center: { select: { title: true } },
  targetJobTitle: { select: { name: true, familyId: true, level: true } },
  targetUnit: { select: { name: true } },
  profile: {
    include: {
      competency: {
        select: { id: true, name: true, scoring: true, sortOrder: true, scale: { include: { levels: true } } },
      },
    },
  },
} as const;
type Basis = Prisma.AssessmentCandidateGetPayload<{ include: typeof basisInclude }>;

/**
 * The basis of recommendations (D-913): the person's most recently finalized result — status
 * «نهایی‌شده» with `finalizedAt`, in a centre that is not cancelled. Draft, reopened or
 * cancelled results never count, and older results are ignored.
 */
export const latestBasis = (personId: string) =>
  db.assessmentCandidate.findFirst({
    where: {
      personId,
      status: "finalized",
      finalizedAt: { not: null },
      center: { status: { not: "cancelled" } },
    },
    orderBy: { finalizedAt: "desc" },
    include: basisInclude,
  });

/** Engine run for one person on the latest basis (null when there is no finalized result). */
export async function gapNeeds(personId: string): Promise<{ basis: Basis; needs: GapNeed[] } | null> {
  const basis = await latestBasis(personId);
  if (!basis) return null;
  const fallback = (await defaultScale())?.levels ?? [];
  const profile = basis.profile.map((p) => ({
    competencyId: p.competencyId,
    name: p.competency.name,
    scoring: p.competency.scoring,
    expectedScore: p.expectedScore,
    consensusScore: p.consensusScore,
    levels: p.competency.scale?.levels ?? fallback,
  }));
  const ids = profile.filter(qualifies).map((p) => p.competencyId);
  if (!ids.length) return { basis, needs: [] };
  const [courses, enrollments, lowest] = await Promise.all([
    db.learningCourse.findMany({
      where: { isActive: true, competencies: { some: { competencyId: { in: ids } } } },
      include: { competencies: true, families: { select: { jobFamilyId: true } } },
    }),
    db.learningEnrollment.findMany({
      where: { personId, status: { in: ["passed", "registered", "in_progress"] } },
      select: { status: true, run: { select: { courseId: true } } },
    }),
    db.learningCourse.aggregate({ where: { isActive: true }, _min: { minGap: true } }),
  ]);
  const needs = recommendCourses({
    profile,
    courses: courses.map((c) => ({
      id: c.id,
      title: c.title,
      familyIds: c.families.map((f) => f.jobFamilyId),
      levels: c.levels,
      minGap: c.minGap,
      targets: c.competencies,
    })),
    audience: { familyId: basis.targetJobTitle.familyId, level: basis.targetJobTitle.level },
    passedCourseIds: new Set(enrollments.filter((e) => e.status === "passed").map((e) => e.run.courseId)),
    enrolledCourseIds: new Set(enrollments.filter((e) => e.status !== "passed").map((e) => e.run.courseId)),
    // Empty catalogue: the default a new course gets (D-918).
    listFrom: lowest._min.minGap ?? DEFAULT_MIN_GAP,
  });
  return { basis, needs };
}

const itemInclude = {
  competency: { select: { name: true } },
  course: { select: { title: true } },
  candidate: { select: { center: { select: { title: true } } } },
  enrollment: { select: { id: true, runId: true, status: true, run: { select: { title: true } } } },
  createdBy: { select: { firstName: true, lastName: true } },
  decidedBy: { select: { firstName: true, lastName: true } },
} as const;
type ItemRow = Prisma.DevelopmentPlanItemGetPayload<{ include: typeof itemInclude }>;

function toItemDto(i: ItemRow, withScores: boolean, basisId: string | null): PlanItemDto {
  const s = planStatusOf(i.status);
  const a = planActionOf(i.actionType);
  return {
    id: i.id,
    competencyId: i.competencyId,
    competency: i.competency.name,
    courseId: i.courseId,
    course: i.course?.title ?? null,
    actionType: a.value,
    actionLabel: a.label,
    status: s.value,
    statusLabel: s.label,
    statusTone: s.tone,
    candidateId: i.candidateId,
    center: i.candidate.center.title,
    currentBasis: i.candidateId === basisId,
    basis: withScores
      ? {
          gap: i.gap,
          expectedScore: i.expectedScore,
          consensusScore: i.consensusScore,
          targetScore: i.targetScore,
          weight: i.weight,
          minGap: i.minGap,
          rank: i.rank,
        }
      : null,
    reason: recommendationReason({ competency: i.competency.name, gap: i.gap, withScores }),
    enrollment: i.enrollment
      ? {
          id: i.enrollment.id,
          runId: i.enrollment.runId,
          run: i.enrollment.run.title,
          statusLabel: enrollmentStatusOf(i.enrollment.status).label,
        }
      : null,
    note: i.note,
    decisionNote: i.decisionNote,
    createdAt: i.createdAt.toISOString(),
    decidedAt: i.decidedAt?.toISOString() ?? null,
    doneAt: i.doneAt?.toISOString() ?? null,
    createdBy: i.createdBy ? fullName(i.createdBy) : null,
    decidedBy: i.decidedBy ? fullName(i.decidedBy) : null,
  };
}

/** Everything the «گپ‌های نیازمند توسعه» card of a person's profile shows. */
export async function developmentNeeds(personId: string, user: CurrentUser): Promise<DevelopmentNeedsDto> {
  const withScores = can(user, "admin.assessment_center");
  const [res, items] = await Promise.all([
    gapNeeds(personId),
    db.developmentPlanItem.findMany({
      where: { personId },
      include: itemInclude,
      orderBy: [{ createdAt: "desc" }],
    }),
  ]);
  const basisId = res?.basis.id ?? null;
  // An item of this basis, or an open one from an earlier basis, stands for the recommendation.
  const itemFor = (competencyId: string, courseId: string) =>
    items.find((i) => i.competencyId === competencyId && i.courseId === courseId && i.candidateId === basisId) ??
    items.find(
      (i) =>
        i.competencyId === competencyId &&
        i.courseId === courseId &&
        OPEN_PLAN_STATUSES.includes(i.status as PlanStatus),
    );
  const rows: NeedRow[] = (res?.needs ?? []).flatMap((n): NeedRow[] => {
    const base = {
      competencyId: n.competencyId,
      competency: n.name,
      gap: withScores ? n.gap : null,
      currentLevel: withScores ? n.currentLevel : null,
      status: n.status,
      taken: n.taken.map((t) => `${t.title} (${t.reason === "passed" ? "قبول شده" : "ثبت‌نام جاری"})`),
      skipped: n.skipped,
    };
    if (!n.suggestions.length)
      return [
        {
          ...base,
          key: n.competencyId,
          course: null,
          reason: recommendationReason({ competency: n.name, gap: n.gap, withScores }),
          item: null,
        },
      ];
    return n.suggestions.map((c) => {
      const it = itemFor(n.competencyId, c.courseId);
      const st = it ? planStatusOf(it.status) : null;
      return {
        ...base,
        key: `${n.competencyId}:${c.courseId}`,
        course: {
          id: c.courseId,
          title: c.title,
          targetLevel: withScores ? c.targetLevel : null,
          minGap: c.minGap,
        },
        reason: recommendationReason({
          competency: n.name,
          gap: n.gap,
          currentLevel: n.currentLevel,
          targetLevel: c.targetLevel,
          withScores,
        }),
        item: it && st ? { id: it.id, statusLabel: st.label, statusTone: st.tone } : null,
      };
    });
  });
  const courseIds = [...new Set(items.filter((i) => i.courseId && i.status === "approved").map((i) => i.courseId!))];
  const runs = courseIds.length
    ? await db.learningRun.findMany({
        where: { courseId: { in: courseIds }, status: { in: [...OPEN_RUN_STATUSES] }, finishedAt: null },
        select: { id: true, courseId: true, title: true, code: true },
        orderBy: [{ startDate: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      })
    : [];
  const b = res?.basis;
  return {
    basis: b
      ? {
          candidateId: b.id,
          center: b.center.title,
          target: `${b.targetJobTitle.name}${b.targetUnit ? ` — ${b.targetUnit.name}` : ""}`,
          finalizedAt: b.finalizedAt!.toISOString(),
        }
      : null,
    withScores,
    canManage: can(user, "admin.learning_development"),
    rows,
    items: items.map((i) => toItemDto(i, withScores, basisId)),
    runs: Object.fromEntries(
      courseIds.map((id) => [
        id,
        runs
          .filter((r) => r.courseId === id)
          .map((r) => ({ value: r.id, label: r.code ? `${r.title} (${toPersianDigits(r.code)})` : r.title })),
      ]),
    ),
  };
}

const itemTitle = (i: { course: { title: string } | null; competency: { name: string } }) =>
  i.course ? `دوره‌ی «${i.course.title}» برای «${i.competency.name}»` : `اقدام توسعه‌ای «${i.competency.name}»`;

/**
 * «ثبت در برنامه‌ی توسعه»: the recommendation is recomputed on the server and must still stand
 * for the latest basis; its basis is snapshotted and a «پیشنهاد دوره» event is written (D-917).
 */
export async function createPlanItem(v: CreatePlanItemValues, actor: CurrentUser) {
  const res = await gapNeeds(v.personId);
  if (!res || res.basis.id !== v.candidateId)
    throw conflict("ارزیابی مبنای این پیشنهاد دیگر آخرین نتیجه‌ی نهایی‌شده‌ی فرد نیست؛ صفحه را تازه کنید");
  const need = res.needs.find((n) => n.competencyId === v.competencyId);
  const rec = need?.suggestions.find((s) => s.courseId === v.courseId);
  if (!need || !rec) throw conflict("این دوره دیگر برای این گپ پیشنهاد نمی‌شود؛ صفحه را تازه کنید");
  const dup = await db.developmentPlanItem.findFirst({
    where: {
      personId: v.personId,
      competencyId: v.competencyId,
      courseId: v.courseId,
      OR: [{ candidateId: v.candidateId }, { status: { in: [...OPEN_PLAN_STATUSES] } }],
    },
    select: { id: true },
  });
  if (dup) throw conflict("این پیشنهاد قبلاً در برنامه‌ی توسعه‌ی فرد ثبت شده است");
  const item = await db.developmentPlanItem.create({
    data: {
      personId: v.personId,
      candidateId: v.candidateId,
      competencyId: v.competencyId,
      courseId: v.courseId,
      gap: need.gap,
      expectedScore: need.expectedScore,
      consensusScore: need.consensusScore,
      targetScore: rec.targetScore,
      weight: rec.weight,
      minGap: rec.minGap,
      rank: rec.rank,
      note: v.note,
      createdById: actor.id,
    },
    include: itemInclude,
  });
  await recordPersonEvent({
    personId: v.personId,
    kind: "learning_recommended",
    occurredAt: item.createdAt,
    title: `پیشنهاد ${itemTitle(item)}`,
    detail: `گپ ${toPersianDigits(need.gap)} در نتیجه‌ی کانون «${res.basis.center.title}» (مورد انتظار ${toPersianDigits(need.expectedScore)}، توافقی ${toPersianDigits(need.consensusScore)})`,
    refType: "development_plan_item",
    refId: item.id,
    confidential: true,
    actorId: actor.id,
  });
  return item;
}

/** Allowed source statuses of each expert action (D-917). */
const FROM: Record<PlanStatusValues["action"], readonly PlanStatus[]> = {
  approve: ["proposed"],
  reject: ["proposed", "approved"],
  cancel: ["proposed", "approved"],
  convert: ["proposed", "approved"],
  complete: ["approved"],
};

/** Approve / reject / cancel / convert to another action / complete a non-course action. */
export async function changePlanStatus(id: string, v: PlanStatusValues, actor: CurrentUser) {
  const cur = await db.developmentPlanItem.findUnique({ where: { id }, include: itemInclude });
  if (!cur) throw notFound();
  if (!FROM[v.action].includes(cur.status as PlanStatus))
    throw conflict(`این اقدام برای آیتمی با وضعیت «${planStatusOf(cur.status).label}» مجاز نیست`);
  if (v.action === "complete" && cur.actionType === "course")
    throw conflict("آیتم دوره با قبولی در اجرای دوره انجام‌شده می‌شود، نه دستی");
  const status: PlanStatus =
    v.action === "approve" || v.action === "convert"
      ? "approved"
      : v.action === "reject"
        ? "rejected"
        : v.action === "cancel"
          ? "cancelled"
          : "done";
  const actionType = (v.action === "convert" ? v.actionType! : cur.actionType) as PlanActionType;
  const item = await db.developmentPlanItem.update({
    where: { id },
    data: {
      status,
      actionType,
      decisionNote: v.note ?? cur.decisionNote,
      decidedAt: new Date(),
      decidedById: actor.id,
      ...(status === "done" ? { doneAt: new Date() } : {}),
    },
    include: itemInclude,
  });
  const phrase = {
    approve: "تأیید شد",
    reject: "رد شد",
    cancel: "لغو شد",
    convert: `به اقدام «${planActionOf(actionType).label}» تبدیل شد`,
    complete: "انجام شد",
  }[v.action];
  await recordPersonEvent({
    personId: cur.personId,
    kind: "development_plan_status",
    occurredAt: new Date(),
    title: `پیشنهاد ${itemTitle(cur)} ${phrase}`,
    detail: v.note,
    refType: "development_plan_item",
    refId: id,
    actorId: actor.id,
  });
  return item;
}

/**
 * «ثبت‌نام در اجرای دوره» for an approved course item: the run must be an open run of the
 * recommended course. Uses the normal enrollment (source «پیشنهاد بر اساس گپ», its own
 * «ثبت‌نام دوره» event, capacity and prerequisite checks), then links every approved item of the
 * person for that course and moves them to «در حال اجرا».
 */
export async function enrollFromPlan(id: string, v: PlanEnrollValues, actor: CurrentUser) {
  const item = await db.developmentPlanItem.findUnique({ where: { id }, include: itemInclude });
  if (!item) throw notFound();
  if (item.status !== "approved" || item.actionType !== "course" || !item.courseId)
    throw conflict("فقط آیتم تأییدشده‌ی نوع دوره در اجرای دوره ثبت‌نام می‌شود");
  const run = await db.learningRun.findUnique({ where: { id: v.runId }, select: { courseId: true } });
  if (!run || run.courseId !== item.courseId)
    throw conflict("این اجرا متعلق به دوره‌ی پیشنهادی نیست", { runId: "اجرای همین دوره را انتخاب کنید" });
  const r = await enrollPeople(v.runId, { personIds: [item.personId], source: "gap" }, actor);
  const enrollment = await db.learningEnrollment.findUnique({
    where: { runId_personId: { runId: v.runId, personId: item.personId } },
    select: { id: true },
  });
  if (!enrollment) throw conflict("ثبت‌نام انجام نشد");
  await db.developmentPlanItem.updateMany({
    where: { personId: item.personId, courseId: item.courseId, status: "approved", actionType: "course" },
    data: { enrollmentId: enrollment.id },
  });
  await syncPlanItems([enrollment.id], actor.id);
  return { ...r, enrollmentId: enrollment.id };
}

export const planItemSummary = (i: { competency: { name: string }; course: { title: string } | null }) =>
  itemTitle(i);
