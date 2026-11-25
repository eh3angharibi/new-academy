import "server-only";
import { foldShare, type SharePart } from "@/components/charts/share";
import { JALALI_MONTHS, dateToJalali } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { CENTER_STATUSES, RECOMMENDATIONS } from "@/modules/assessment-centers/kinds";
import { jalaliYearBounds } from "./kpis";
import type { Ranked } from "./people";

export type AssessmentSection = {
  monthly: number[];
  scoreBands: Ranked;
  recommendations: SharePart[];
  centers: SharePart[];
  /** Competencies with the largest average shortfall (expected − consensus), worst first. */
  gaps: { label: string; value: number; people: number }[];
};

const SCORE_BANDS = Array.from({ length: 10 }, (_, i) => ({
  min: i * 10,
  label: `${(i * 10).toLocaleString("fa-IR")}–${(i * 10 + 10).toLocaleString("fa-IR")}`,
}));

/** Finalized results of a Jalali year: per month, score spread, recommendations and gaps (D-1104). */
export async function assessmentSection(year: number): Promise<AssessmentSection> {
  const { from, to } = jalaliYearBounds(year);
  const finalizedIn = { finalizedAt: { gte: from, lt: to } };
  const [candidates, centers, items] = await Promise.all([
    db.assessmentCandidate.findMany({
      where: finalizedIn,
      select: { finalizedAt: true, finalScore: true, recommendation: true },
    }),
    db.assessmentCenter.groupBy({ by: ["status"], _count: { _all: true } }),
    db.assessmentProfileItem.findMany({
      where: { candidate: finalizedIn, consensusScore: { not: null }, expectedScore: { not: null } },
      select: { consensusScore: true, expectedScore: true, competency: { select: { name: true } } },
    }),
  ]);

  const monthly = JALALI_MONTHS.map(() => 0);
  const bands = SCORE_BANDS.map((b) => ({ label: b.label, value: 0 }));
  const recs = new Map<string, number>();
  for (const c of candidates) {
    monthly[dateToJalali(c.finalizedAt!).jm - 1]!++;
    if (c.finalScore !== null) {
      const s = c.finalScore.toNumber();
      bands[Math.min(9, Math.max(0, Math.floor(s / 10)))]!.value++;
    }
    if (c.recommendation) recs.set(c.recommendation, (recs.get(c.recommendation) ?? 0) + 1);
  }

  const gapSum = new Map<string, { sum: number; n: number }>();
  for (const it of items) {
    const g = gapSum.get(it.competency.name) ?? { sum: 0, n: 0 };
    g.sum += Math.max(0, it.expectedScore! - it.consensusScore!);
    g.n++;
    gapSum.set(it.competency.name, g);
  }
  const gaps = [...gapSum]
    .map(([label, g]) => ({ label, value: Math.round((g.sum / g.n) * 10) / 10, people: g.n }))
    .filter((g) => g.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  const statusCount = new Map(centers.map((c) => [c.status, c._count._all]));
  return {
    monthly,
    scoreBands: bands,
    // Ordered scales keep their own order (not ranked by size).
    recommendations: RECOMMENDATIONS.map((r) => ({
      key: r.value,
      label: r.label,
      value: recs.get(r.value) ?? 0,
    })),
    centers: foldShare(
      CENTER_STATUSES.map((s) => ({ key: s.value, label: s.label, value: statusCount.get(s.value) ?? 0 })),
    ),
    gaps,
  };
}
