/** Pure quality arithmetic of centre reviews (D-809). Client-safe. */
import { round } from "@/lib/normalize";
import { SATISFACTORY_PERCENT } from "@/modules/assessment-centers/kinds";

export type ScoredAnswer = { score: number; maxScore: number };

/** One review: total, maximum and percentage (null when nothing was scored). */
export function reviewTotals(answers: readonly ScoredAnswer[]) {
  const total = answers.reduce((s, a) => s + a.score, 0);
  const max = answers.reduce((s, a) => s + a.maxScore, 0);
  const percent = max ? round((total / max) * 100, 1) : null;
  return { total, max, percent, satisfactory: percent === null ? null : percent >= SATISFACTORY_PERCENT };
}

/** A centre: the mean of its reviews’ percentages (each review weighs the same). */
export function centerQualityOf(reviews: readonly (readonly ScoredAnswer[])[]) {
  const percents = reviews.map((r) => reviewTotals(r).percent).filter((p): p is number => p !== null);
  const percent = percents.length ? round(percents.reduce((s, p) => s + p, 0) / percents.length, 1) : null;
  return {
    reviews: reviews.length,
    percent,
    satisfactory: percent === null ? null : percent >= SATISFACTORY_PERCENT,
  };
}
