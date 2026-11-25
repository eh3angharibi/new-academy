/** Client-safe helpers for score bands of a rating scale (D-801). */
export type ScaleBand = { title: string; minScore: number };

/** Bands sorted low → high, each with its exclusive upper bound (`maxScore` 100 is inclusive). */
export function bandsWithMax<T extends ScaleBand>(levels: readonly T[]): (T & { maxScore: number })[] {
  const sorted = [...levels].sort((a, b) => a.minScore - b.minScore);
  return sorted.map((l, i) => ({ ...l, maxScore: i < sorted.length - 1 ? sorted[i + 1]!.minScore : 100 }));
}

/** The band a 0..100 score falls into (null when there are no bands or no score). */
export function levelFor<T extends ScaleBand>(
  levels: readonly T[],
  score: number | null | undefined,
): T | null {
  if (score == null || !levels.length) return null;
  let hit: T | null = null;
  for (const l of [...levels].sort((a, b) => a.minScore - b.minScore)) if (score >= l.minScore) hit = l;
  return hit;
}
