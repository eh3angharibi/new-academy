import "server-only";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, forbidden, notFound, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { RATING_OPEN, centerStatusOf, toolMethodOf } from "@/modules/assessment-centers/kinds";
import {
  competencyCategoryOf,
  scoringModeOf,
  type CompetencyCategory,
  type ScoringMode,
} from "@/modules/competencies/categories";
import { defaultScale } from "@/modules/rating-scales/service";
import type { MyCandidate, RatingSheet, RatingSheetValues, SheetCompetency } from "./schema";

registerTableLabels({
  assessment_ratings: "نمره‌های خام ارزیابان",
  assessment_profile_items: "نیم‌رخ شایستگی",
});

const competencyInclude = {
  indicators: { orderBy: { sortOrder: "asc" } },
  scale: { include: { levels: true } },
} as const;

/** Everything about a candidate the sheet and the integration page need. */
const candidateInclude = {
  person: { select: { firstName: true, lastName: true } },
  targetJobTitle: { select: { name: true } },
  targetUnit: { select: { name: true } },
  competencyModel: {
    select: {
      name: true,
      version: true,
      items: {
        select: {
          competencyId: true,
          weight: true,
          isRequired: true,
          expectedScore: true,
          sortOrder: true,
        },
      },
    },
  },
  center: {
    include: {
      exercises: {
        orderBy: { sortOrder: "asc" },
        include: {
          tool: { select: { name: true, method: true } },
          competencies: { include: { competency: { include: competencyInclude } } },
        },
      },
    },
  },
  assessors: { include: { assessor: { select: { id: true, firstName: true, lastName: true } } } },
} as const;

export async function loadCandidate(candidateId: string) {
  const c = await db.assessmentCandidate.findUnique({
    where: { id: candidateId },
    include: candidateInclude,
  });
  if (!c) throw notFound();
  return c;
}
type Loaded = Awaited<ReturnType<typeof loadCandidate>>;
type Fallback = Awaited<ReturnType<typeof defaultScale>>;
type CompRow = Loaded["center"]["exercises"][number]["competencies"][number]["competency"];

export const toSheetCompetency = (c: CompRow, fallback: Fallback): SheetCompetency => ({
  id: c.id,
  name: c.name,
  category: competencyCategoryOf(c.category).value as CompetencyCategory,
  categoryLabel: competencyCategoryOf(c.category).label,
  scoring: scoringModeOf(c.scoring).value as ScoringMode,
  indicators: c.indicators.map((i) => i.text),
  levels: (c.scale ?? fallback)?.levels.map((l) => ({ title: l.title, minScore: l.minScore })) ?? [],
});

/**
 * Cells of the sheet (D-810): each exercise’s competencies, narrowed to the candidate’s model
 * when there is one (a competency outside the model is not rated for this person).
 */
export function sheetExercises(c: Loaded, fallback: Fallback) {
  const inModel = c.competencyModel ? new Set(c.competencyModel.items.map((i) => i.competencyId)) : null;
  return c.center.exercises.map((e) => ({
    id: e.id,
    toolName: e.tool.name,
    methodLabel: toolMethodOf(e.tool.method).label,
    sessionDate: isoDate(e.sessionDate),
    competencies: e.competencies
      .map((k) => k.competency)
      .filter((k) => !inModel || inModel.has(k.id))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"))
      .map((k) => toSheetCompetency(k, fallback)),
  }));
}

export const candidateHead = (c: Loaded): RatingSheet["candidate"] => ({
  id: c.id,
  fullName: fullName(c.person),
  target: `${c.targetJobTitle.name}${c.targetUnit ? ` — ${c.targetUnit.name}` : ""}`,
  center: { id: c.center.id, code: c.center.code, title: c.center.title },
  model: c.competencyModel ? `${c.competencyModel.name} (نسخه‌ی ${c.competencyModel.version})` : null,
});

/** Why a sheet is read-only, or null when it can be edited. */
export function lockReason(c: Pick<Loaded, "finalizedAt"> & { center: { status: string } }) {
  if (c.finalizedAt) return "نتیجه‌ی این فرد نهایی شده است";
  if (!RATING_OPEN.includes(c.center.status as never)) {
    return `ثبت نمره فقط در وضعیت «در حال اجرا» یا «یکپارچه‌سازی» کانون ممکن است (وضعیت فعلی: ${centerStatusOf(c.center.status).label})`;
  }
  return null;
}

/** The assessor must be assigned to the candidate without a declared conflict. */
function assignment(c: Loaded, assessorId: string) {
  const a = c.assessors.find((x) => x.assessorId === assessorId);
  if (!a) throw forbidden("این ارزیاب به این فرد تخصیص داده نشده است");
  if (a.hasConflict) throw forbidden("ارزیاب برای این فرد تعارض منافع اعلام کرده است");
  return a;
}

export async function getSheet(candidateId: string, assessorId: string): Promise<RatingSheet> {
  const [c, fallback] = await Promise.all([loadCandidate(candidateId), defaultScale()]);
  const a = assignment(c, assessorId);
  const ratings = await db.assessmentRating.findMany({
    where: { candidateId, assessorId },
    select: { exerciseId: true, competencyId: true, score: true, passed: true, evidence: true },
  });
  const reason = lockReason(c);
  return {
    candidate: candidateHead(c),
    assessor: { id: assessorId, fullName: fullName(a.assessor) },
    editable: !reason,
    lockedReason: reason,
    exercises: sheetExercises(c, fallback),
    ratings,
  };
}

/** Saves a sheet: non-empty cells are upserted, emptied cells deleted. Cells must be on the sheet. */
export async function saveSheet(candidateId: string, assessorId: string, v: RatingSheetValues) {
  const [c, fallback] = await Promise.all([loadCandidate(candidateId), defaultScale()]);
  assignment(c, assessorId);
  const reason = lockReason(c);
  if (reason) throw conflict(reason);
  const cells = new Map<string, SheetCompetency>();
  for (const e of sheetExercises(c, fallback))
    for (const k of e.competencies) cells.set(`${e.id}:${k.id}`, k);
  const upserts: RatingSheetValues["ratings"] = [];
  const clears: { exerciseId: string; competencyId: string }[] = [];
  v.ratings.forEach((r, i) => {
    const k = cells.get(`${r.exerciseId}:${r.competencyId}`);
    if (!k) throw badRequest("این شایستگی در این تمرین برای این فرد سنجیده نمی‌شود");
    const value = {
      ...r,
      score: k.scoring === "gate" ? null : r.score,
      passed: k.scoring === "gate" ? r.passed : null,
      evidence: r.evidence?.trim() || null,
    };
    if (k.scoring === "scored" && value.score === null && value.evidence) {
      throw badRequest(`برای «${k.name}» نمره را هم وارد کنید`, { [`ratings.${i}.score`]: "نمره لازم است" });
    }
    if (value.score === null && value.passed === null && !value.evidence) clears.push(r);
    else upserts.push(value);
  });
  await db.$transaction([
    ...clears.map((r) =>
      db.assessmentRating.deleteMany({
        where: { candidateId, assessorId, exerciseId: r.exerciseId, competencyId: r.competencyId },
      }),
    ),
    ...upserts.map((r) =>
      db.assessmentRating.upsert({
        where: {
          candidateId_assessorId_exerciseId_competencyId: {
            candidateId,
            assessorId,
            exerciseId: r.exerciseId,
            competencyId: r.competencyId,
          },
        },
        create: {
          candidateId,
          assessorId,
          exerciseId: r.exerciseId,
          competencyId: r.competencyId,
          score: r.score,
          passed: r.passed,
          evidence: r.evidence,
        },
        update: { score: r.score, passed: r.passed, evidence: r.evidence },
      }),
    ),
  ]);
  return getSheet(candidateId, assessorId);
}

/** The bank record linked to a signed-in user (403 when the user is not an assessor of the bank). */
export async function assessorOfUser(userId: string) {
  const a = await db.assessor.findUnique({ where: { userId }, select: { id: true, isActive: true } });
  if (!a || !a.isActive) throw forbidden("حساب شما به ارزیاب فعالی در بانک ارزیابان وصل نیست");
  return a.id;
}

/** The assessor's candidates (no conflict) in non-cancelled centres, with sheet progress. */
export async function myCandidates(assessorId: string): Promise<MyCandidate[]> {
  const links = await db.assessmentCandidateAssessor.findMany({
    where: { assessorId, hasConflict: false, candidate: { center: { status: { not: "cancelled" } } } },
    select: { candidateId: true },
  });
  const ids = links.map((l) => l.candidateId);
  // One query for all candidates and one for all rating counts (not one pair per candidate).
  const [fallback, rows, counts] = await Promise.all([
    defaultScale(),
    db.assessmentCandidate.findMany({ where: { id: { in: ids } }, include: candidateInclude }),
    db.assessmentRating.groupBy({
      by: ["candidateId"],
      where: { candidateId: { in: ids }, assessorId },
      _count: { _all: true },
    }),
  ]);
  const filledOf = new Map(counts.map((r) => [r.candidateId, r._count._all]));
  const out: MyCandidate[] = [];
  for (const c of rows) {
    const candidateId = c.id;
    const cells = sheetExercises(c, fallback).reduce((n, e) => n + e.competencies.length, 0);
    const filled = filledOf.get(candidateId) ?? 0;
    out.push({
      candidateId,
      fullName: fullName(c.person),
      target: candidateHead(c).target,
      center: {
        id: c.center.id,
        code: c.center.code,
        title: c.center.title,
        statusLabel: centerStatusOf(c.center.status).label,
      },
      editable: !lockReason(c),
      cells,
      filled: Math.min(filled, cells),
      finalized: !!c.finalizedAt,
    });
  }
  return out.sort(
    (a, b) => Number(b.editable) - Number(a.editable) || a.fullName.localeCompare(b.fullName, "fa"),
  );
}
