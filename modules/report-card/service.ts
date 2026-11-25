import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { round } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { candidateStatusOf, recommendationOf, type Recommendation } from "@/modules/assessment-centers/kinds";
import {
  competencyCategoryOf,
  scoringModeOf,
  type CompetencyCategory,
  type ScoringMode,
} from "@/modules/competencies/categories";
import { levelFor } from "@/modules/rating-scales/levels";
import { defaultScale } from "@/modules/rating-scales/service";
import { learningSection, organizingSection } from "./person-sections";
import type { AssessmentEntry, ProfileRow, ReportCard, ResultRow } from "./schema";

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

const include = {
  center: { select: { id: true, code: true, title: true } },
  targetJobTitle: { select: { name: true } },
  targetUnit: { select: { name: true } },
  competencyModel: { select: { name: true, version: true } },
  person: { select: { id: true, firstName: true, lastName: true, nationalId: true } },
  detailedReport: { select: { originalName: true, mimeType: true, size: true } },
} as const;
type Row = Prisma.AssessmentCandidateGetPayload<{ include: typeof include }>;

const target = (r: Row) => `${r.targetJobTitle.name}${r.targetUnit ? ` — ${r.targetUnit.name}` : ""}`;

function toEntry(r: Row): AssessmentEntry {
  const rec = r.recommendation ? recommendationOf(r.recommendation) : null;
  return {
    candidateId: r.id,
    center: r.center,
    target: target(r),
    statusLabel: candidateStatusOf(r.status).label,
    finalizedAt: r.finalizedAt?.toISOString() ?? null,
    centerScore: num(r.centerScore),
    psychologyScore: num(r.psychologyScore),
    finalScore: num(r.finalScore),
    developabilityScore: r.developabilityScore,
    gatePassed: r.gatePassed,
    recommendation: rec ? (rec.value as Recommendation) : null,
    recommendationLabel: rec?.label ?? null,
    strengths: r.strengths,
    developmentAreas: r.developmentAreas,
    growthCenterOpinion: r.growthCenterOpinion,
    centerExpertOpinion: r.centerExpertOpinion,
    model: r.competencyModel ? `${r.competencyModel.name} (نسخه‌ی ${r.competencyModel.version})` : null,
    detailedReport: r.detailedReport
      ? {
          name: r.detailedReport.originalName,
          mimeType: r.detailedReport.mimeType,
          size: r.detailedReport.size,
          attachedAt: r.detailedReportAt?.toISOString() ?? null,
        }
      : null,
  };
}

/** Consensus profile of a finalized candidate, with peer averages per competency (D-813). */
async function profileOf(candidateId: string): Promise<ProfileRow[]> {
  const [items, fallback] = await Promise.all([
    db.assessmentProfileItem.findMany({
      where: { candidateId },
      include: { competency: { include: { scale: { include: { levels: true } } } } },
    }),
    defaultScale(),
  ]);
  const ids = items.map((i) => i.competencyId);
  const peers = await db.assessmentProfileItem.groupBy({
    by: ["competencyId"],
    where: {
      competencyId: { in: ids },
      consensusScore: { not: null },
      candidate: { finalizedAt: { not: null } },
    },
    _avg: { consensusScore: true },
    _count: { consensusScore: true },
  });
  const order = new Map(items.map((i) => [i.competencyId, i.competency.sortOrder]));
  return items
    .map((i): ProfileRow => {
      const c = i.competency;
      const peer = peers.find((p) => p.competencyId === i.competencyId);
      const scoring = scoringModeOf(c.scoring).value as ScoringMode;
      return {
        competencyId: c.id,
        name: c.name,
        category: competencyCategoryOf(c.category).value as CompetencyCategory,
        categoryLabel: competencyCategoryOf(c.category).label,
        scoring,
        expectedScore: i.expectedScore,
        score: i.consensusScore,
        passed: i.passed,
        gap:
          i.consensusScore !== null && i.expectedScore !== null ? i.expectedScore - i.consensusScore : null,
        level: levelFor((c.scale ?? fallback)?.levels ?? [], i.consensusScore)?.title ?? null,
        note: i.note,
        average: peer?._avg.consensusScore == null ? null : round(peer._avg.consensusScore, 1),
        peers: peer?._count.consensusScore ?? 0,
      };
    })
    .sort(
      (a, b) => order.get(a.competencyId)! - order.get(b.competencyId)! || a.name.localeCompare(b.name, "fa"),
    );
}

/** Strongest, middle and weakest scored competency (by consensus). */
function highlights(profile: ProfileRow[]) {
  const scored = profile
    .filter((p) => p.scoring === "scored" && p.score !== null)
    .sort((a, b) => b.score! - a.score!);
  if (!scored.length) return { best: null, middle: null, weakest: null };
  return {
    best: scored[0]!,
    middle: scored.length > 2 ? scored[Math.floor(scored.length / 2)]! : null,
    weakest: scored.length > 1 ? scored[scored.length - 1]! : null,
  };
}

/** Everything on a person’s report card (D-813). */
export async function getReportCard(personId: string): Promise<ReportCard> {
  const rows = await db.assessmentCandidate.findMany({
    where: { personId },
    include,
    orderBy: [{ finalizedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
  });
  const assessments = rows.map(toEntry);
  const latestRow = rows.find((r) => r.finalizedAt);
  const profile = latestRow ? await profileOf(latestRow.id) : [];
  const [learning, organizing] = await Promise.all([
    learningSection(personId, profile),
    organizingSection(personId),
  ]);
  return {
    personId,
    latest: latestRow ? { ...toEntry(latestRow), profile } : null,
    highlights: highlights(profile),
    assessments,
    learning,
    organizing,
  };
}

/** Every finalized result, newest first (the results list). */
export async function finalizedResults(): Promise<ResultRow[]> {
  const rows = await db.assessmentCandidate.findMany({
    where: { finalizedAt: { not: null } },
    include,
    orderBy: { finalizedAt: "desc" },
  });
  return rows.map((r) => {
    const e = toEntry(r);
    return {
      candidateId: r.id,
      personId: r.person.id,
      fullName: fullName(r.person),
      nationalId: r.person.nationalId,
      center: r.center,
      target: e.target,
      finalScore: e.finalScore,
      centerScore: e.centerScore,
      psychologyScore: e.psychologyScore,
      recommendation: e.recommendation,
      recommendationLabel: e.recommendationLabel,
      finalizedAt: e.finalizedAt!,
    };
  });
}
