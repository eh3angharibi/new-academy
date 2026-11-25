/** Pure part-to-whole helpers, safe to import from server services (no UI imports). */

/** Categorical slots `--chart-1..6`; a seventh part folds into «سایر». */
export const MAX_SERIES = 6;

export type SharePart = { key: string; label: string; value: number; detail?: string };

/** Folds parts beyond `max` (smallest first) into one «سایر» part. */
export function foldShare(parts: SharePart[], max = MAX_SERIES): SharePart[] {
  const sorted = [...parts].filter((p) => p.value > 0).sort((a, b) => b.value - a.value);
  if (sorted.length <= max) return sorted;
  const head = sorted.slice(0, max - 1);
  const rest = sorted.slice(max - 1).reduce((a, p) => a + p.value, 0);
  return [...head, { key: "__other", label: "سایر", value: rest }];
}
