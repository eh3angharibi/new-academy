/**
 * Pure result arithmetic of the integration session (D-811). Client-safe, so the integration
 * page previews exactly what finalization stores.
 */
import { round } from "@/lib/normalize";
import { competencyCategoryOf } from "@/modules/competencies/categories";

export type ResultItem = {
  category: string;
  scoring: string;
  /** Weight from the competency model (1 without a model). */
  weight: number;
  consensusScore: number | null;
  passed: boolean | null;
};

export type ComputedResults = {
  centerScore: number | null;
  psychologyScore: number | null;
  finalScore: number | null;
  /** null = no gate competency decided; false = at least one gate failed. */
  gatePassed: boolean | null;
};

/** Weighted mean of the scored items of one score group (null when none has a consensus). */
function groupScore(items: ResultItem[], group: "center" | "psychology") {
  const scored = items.filter(
    (i) =>
      i.scoring === "scored" &&
      i.consensusScore !== null &&
      competencyCategoryOf(i.category).scoreGroup === group,
  );
  const w = scored.reduce((s, i) => s + i.weight, 0);
  return w ? round(scored.reduce((s, i) => s + i.weight * i.consensusScore!, 0) / w, 2) : null;
}

/**
 * Centre score (general, specialized, organizational, context) and psychology score are weighted
 * means of consensus scores; descriptive competencies never count. Final = the centre’s weights;
 * when one group is empty the other stands alone. Any failed gate fails the gate.
 */
export function computeResults(
  items: ResultItem[],
  weights: { centerWeight: number; psychologyWeight: number },
): ComputedResults {
  const centerScore = groupScore(items, "center");
  const psychologyScore = groupScore(items, "psychology");
  let finalScore: number | null = null;
  if (centerScore !== null && psychologyScore !== null) {
    finalScore = round(
      (centerScore * weights.centerWeight + psychologyScore * weights.psychologyWeight) / 100,
      2,
    );
  } else {
    finalScore = centerScore ?? psychologyScore;
  }
  const gates = items.filter((i) => i.scoring === "gate" && i.passed !== null);
  const gatePassed = gates.length ? gates.every((g) => g.passed) : null;
  return { centerScore, psychologyScore, finalScore, gatePassed };
}

/** Mean of raw scores and pass votes of one competency across assessors and exercises. */
export function rawSummary(ratings: { score: number | null; passed: boolean | null }[]) {
  const scores = ratings.map((r) => r.score).filter((s): s is number => s !== null);
  const votes = ratings.map((r) => r.passed).filter((p): p is boolean => p !== null);
  return {
    average: scores.length ? round(scores.reduce((s, x) => s + x, 0) / scores.length, 1) : null,
    passVotes: votes.filter(Boolean).length,
    failVotes: votes.filter((v) => !v).length,
  };
}
