import "server-only";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { badRequest, conflict } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { candidateStatusOf, recommendationOf, type Recommendation } from "@/modules/assessment-centers/kinds";
import { defaultScale } from "@/modules/rating-scales/service";
import { recordResultEvent } from "@/modules/person-events/service";
import { computeResults, rawSummary } from "./results";
import type { IntegrationItem, IntegrationValues, IntegrationView, SheetCompetency } from "./schema";
import { candidateHead, loadCandidate, sheetExercises, toSheetCompetency } from "./service";

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

/**
 * The integration session’s view of a candidate (D-811): the model’s competencies (or, without a
 * model, every competency observed in the exercises) with each assessor’s raw ratings, the raw
 * average / pass votes, the consensus already saved, and the result.
 */
export async function getIntegration(candidateId: string): Promise<IntegrationView> {
  const [c, fallback] = await Promise.all([loadCandidate(candidateId), defaultScale()]);
  const [ratings, profile, finalizer] = await Promise.all([
    db.assessmentRating.findMany({
      where: { candidateId },
      include: {
        assessor: { select: { firstName: true, lastName: true } },
        exercise: { select: { tool: { select: { name: true } } } },
      },
    }),
    db.assessmentProfileItem.findMany({ where: { candidateId } }),
    c.finalizedById
      ? db.user.findUnique({ where: { id: c.finalizedById }, select: { firstName: true, lastName: true } })
      : null,
  ]);
  const exercises = sheetExercises(c, fallback);

  // Competencies of the profile: the model's items in order, else those observed in exercises.
  let comps: (SheetCompetency & { weight: number; isRequired: boolean; expectedScore: number | null })[];
  if (c.competencyModel) {
    const rows = await db.competency.findMany({
      where: { id: { in: c.competencyModel.items.map((i) => i.competencyId) } },
      include: { indicators: { orderBy: { sortOrder: "asc" } }, scale: { include: { levels: true } } },
    });
    comps = [...c.competencyModel.items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((i) => ({
        ...toSheetCompetency(
          rows.find((r) => r.id === i.competencyId)!,
          fallback,
        ),
        weight: i.weight,
        isRequired: i.isRequired,
        expectedScore: i.expectedScore,
      }));
  } else {
    const seen = new Map<string, SheetCompetency>();
    for (const e of exercises) for (const k of e.competencies) seen.set(k.id, k);
    comps = [...seen.values()].map((k) => ({ ...k, weight: 1, isRequired: true, expectedScore: null }));
  }

  const items: IntegrationItem[] = comps.map((k) => {
    const mine = ratings.filter((r) => r.competencyId === k.id);
    const p = profile.find((x) => x.competencyId === k.id);
    return {
      ...k,
      expectedScore: p?.expectedScore ?? k.expectedScore,
      ratings: mine.map((r) => ({
        assessor: fullName(r.assessor),
        exercise: r.exercise.tool.name,
        score: r.score,
        passed: r.passed,
        evidence: r.evidence,
      })),
      raw: rawSummary(mine),
      consensusScore: p?.consensusScore ?? null,
      passed: p?.passed ?? null,
      note: p?.note ?? null,
    };
  });

  const cells = exercises.reduce((n, e) => n + e.competencies.length, 0);
  const assessors = c.assessors
    .filter((a) => !a.hasConflict)
    .map((a) => ({
      id: a.assessorId,
      fullName: fullName(a.assessor),
      cells,
      filled: Math.min(ratings.filter((r) => r.assessorId === a.assessorId).length, cells),
    }));

  return {
    candidate: { ...candidateHead(c), statusLabel: candidateStatusOf(c.status).label },
    weights: { centerWeight: c.center.centerWeight, psychologyWeight: c.center.psychologyWeight },
    items,
    assessors,
    result: {
      centerScore: num(c.centerScore),
      psychologyScore: num(c.psychologyScore),
      finalScore: num(c.finalScore),
      gatePassed: c.gatePassed,
      developabilityScore: c.developabilityScore,
      recommendation: c.recommendation ? (recommendationOf(c.recommendation).value as Recommendation) : null,
      growthCenterOpinion: c.growthCenterOpinion,
      centerExpertOpinion: c.centerExpertOpinion,
      strengths: c.strengths,
      developmentAreas: c.developmentAreas,
      finalizedAt: c.finalizedAt?.toISOString() ?? null,
      finalizedBy: finalizer ? fullName(finalizer) : null,
    },
  };
}

/**
 * Saves the consensus profile and the result (D-811). With `finalize`: every required
 * competency needs its consensus (score, or pass/fail for gates), a recommendation is required, a
 * failed gate forces «عدم تأیید», and the computed scores are stored and locked.
 */
export async function saveIntegration(candidateId: string, v: IntegrationValues, user: CurrentUser) {
  const view = await getIntegration(candidateId);
  if (view.result.finalizedAt) throw conflict("نتیجه نهایی شده است؛ برای ویرایش ابتدا آن را بازگشایی کنید");
  const byId = new Map(view.items.map((i) => [i.id, i]));
  const items = v.items.map((it, i) => {
    const k = byId.get(it.competencyId);
    if (!k)
      throw badRequest("این شایستگی در نیم‌رخ این فرد نیست", { [`items.${i}.competencyId`]: "نامعتبر" });
    return {
      ...it,
      consensusScore: k.scoring === "gate" ? null : it.consensusScore,
      passed: k.scoring === "gate" ? it.passed : null,
      note: it.note?.trim() || null,
      k,
    };
  });
  const computed = computeResults(
    items.map((i) => ({
      category: i.k.category,
      scoring: i.k.scoring,
      weight: i.k.weight,
      consensusScore: i.consensusScore,
      passed: i.passed,
    })),
    view.weights,
  );

  if (v.finalize) {
    const missing = items.filter(
      (i) =>
        i.k.isRequired &&
        (i.k.scoring === "gate" ? i.passed === null : i.k.scoring === "scored" && i.consensusScore === null),
    );
    if (missing.length) {
      throw badRequest(`نمره‌ی توافقی این شایستگی‌ها ثبت نشده: ${missing.map((m) => m.k.name).join("، ")}`);
    }
    if (!v.recommendation) throw badRequest("توصیه‌ی نهایی را انتخاب کنید", { recommendation: "لازم است" });
    if (computed.gatePassed === false && v.recommendation !== "reject") {
      throw badRequest("فرد در شایستگی دروازه رد شده است؛ توصیه باید «عدم تأیید» باشد", {
        recommendation: "با رد در دروازه فقط «عدم تأیید»",
      });
    }
  }

  const cur = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    select: { status: true, center: { select: { status: true } } },
  });
  // A cancelled centre yields no result: it would be the «latest result» of the report card and
  // succession while IDP recommendations ignore it (D-913).
  if (v.finalize && cur!.center.status === "cancelled") {
    throw conflict("کانون لغو شده است؛ نتیجه‌ی آن نهایی نمی‌شود");
  }
  const status = v.finalize
    ? "finalized"
    : ["nominated", "invited", "present"].includes(cur!.status)
      ? "assessed"
      : cur!.status;
  await db.$transaction(async (tx) => {
    // Saved only while still not finalized: a concurrent «نهایی‌سازی» cannot overwrite the locked
    // profile or write a second «نتیجه نهایی شد» event.
    const { count } = await tx.assessmentCandidate.updateMany({
      where: { id: candidateId, finalizedAt: null },
      data: { updatedAt: new Date() },
    });
    if (!count) throw conflict("نتیجه هم‌زمان نهایی شده است؛ صفحه را تازه کنید");
    await tx.assessmentProfileItem.deleteMany({ where: { candidateId } });
    await tx.assessmentProfileItem.createMany({
      data: items
        .filter((i) => i.consensusScore !== null || i.passed !== null || i.note)
        .map((i) => ({
          candidateId,
          competencyId: i.competencyId,
          consensusScore: i.consensusScore,
          passed: i.passed,
          note: i.note,
          expectedScore: i.k.expectedScore,
        })),
    });
    await tx.assessmentCandidate.update({
      where: { id: candidateId },
      data: {
        ...computed,
        developabilityScore: v.developabilityScore,
        recommendation: v.recommendation,
        growthCenterOpinion: v.growthCenterOpinion?.trim() || null,
        centerExpertOpinion: v.centerExpertOpinion?.trim() || null,
        strengths: v.strengths?.trim() || null,
        developmentAreas: v.developmentAreas?.trim() || null,
        status,
        ...(v.finalize ? { finalizedAt: new Date(), finalizedById: user.id } : {}),
      },
    });
  });
  if (v.finalize) await recordResultEvent(candidateId, "result_finalized", user.id);
  return getIntegration(candidateId);
}

/** Unlocks a finalized result for correction; status returns to «ارزیابی‌شده». */
export async function reopenIntegration(candidateId: string, user: CurrentUser) {
  const c = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    select: { finalizedAt: true },
  });
  if (!c?.finalizedAt) throw conflict("نتیجه‌ی این فرد نهایی نشده است");
  // Only the finalization that was read is undone (no second «بازگشایی» event on a double submit).
  const { count } = await db.assessmentCandidate.updateMany({
    where: { id: candidateId, finalizedAt: c.finalizedAt },
    data: { finalizedAt: null, finalizedById: null, status: "assessed" },
  });
  if (!count) throw conflict("نتیجه هم‌زمان تغییر کرده است؛ صفحه را تازه کنید");
  await recordResultEvent(candidateId, "result_reopened", user.id);
  return getIntegration(candidateId);
}
