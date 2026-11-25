/**
 * Client-safe constants and pure rules of competency models (D-804, D-805).
 */
export const MODELS_HREF = "/admin/competencies/models";
export const MODELS_API = "/api/admin/competency-models";
export const MODELS_TITLE = "مدل‌های شایستگی";

export const MODEL_STATUSES = [
  { value: "draft", label: "پیش‌نویس", tone: "warning" },
  { value: "approved", label: "تأییدشده", tone: "success" },
  { value: "archived", label: "بایگانی", tone: "neutral" },
] as const;

export type ModelStatus = (typeof MODEL_STATUSES)[number]["value"];
export const modelStatusOf = (v: string) => MODEL_STATUSES.find((s) => s.value === v) ?? MODEL_STATUSES[0];

/** What a model applies to; null / empty = every family, every level, the general (no entry path) model. */
export type ModelScope = { familyId: string | null; levels: number[]; entryPathId: string | null };

/** A seat to find expectations for: its job family and level, and the entry path (if any). */
export type ModelSeat = { familyId: string; level: number; entryPathId?: string | null };

const overlaps = (a: number[], b: number[]) => !a.length || !b.length || a.some((x) => b.includes(x));

/**
 * Two approved models may not compete for the same seat at the same specificity: same entry path
 * (or both general), same family (or both «all») and overlapping levels.
 */
export const scopesCollide = (a: ModelScope, b: ModelScope) =>
  a.entryPathId === b.entryPathId && a.familyId === b.familyId && overlaps(a.levels, b.levels);

/** True when `m` covers the seat. A model of another entry path never applies. */
export const covers = (m: ModelScope, s: ModelSeat) =>
  (m.familyId === null || m.familyId === s.familyId) &&
  (!m.levels.length || m.levels.includes(s.level)) &&
  (m.entryPathId === null || m.entryPathId === (s.entryPathId ?? null));

/** Entry path beats family beats explicit levels (D-805). */
const specificity = (m: ModelScope) =>
  (m.entryPathId ? 4 : 0) + (m.familyId ? 2 : 0) + (m.levels.length ? 1 : 0);

/** The most specific approved model covering the seat, or null. */
export function pickModel<T extends ModelScope>(approved: readonly T[], seat: ModelSeat): T | null {
  let best: T | null = null;
  for (const m of approved) {
    if (covers(m, seat) && (!best || specificity(m) > specificity(best))) best = m;
  }
  return best;
}
