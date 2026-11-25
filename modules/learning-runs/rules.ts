/**
 * Pure scoring rules of course runs (SPEC rules 5–6, D-905). Client-safe; unit-tested.
 */
import { round } from "@/lib/normalize";
import type { CriterionSource } from "@/modules/learning-courses/kinds";
import type { AttendanceStatus } from "./kinds";

/** A run's snapshot of one evaluation criterion. */
export type RunCriterion = { key: string; label: string; weight: number; source: CriterionSource };

/** Freezes the course's criteria onto a new run, with stable keys c1, c2, … */
export const snapshotCriteria = (
  criteria: readonly { label: string; weight: number; source: CriterionSource }[],
): RunCriterion[] =>
  criteria.map((c, i) => ({ key: `c${i + 1}`, label: c.label, weight: c.weight, source: c.source }));

/**
 * Share of counted sessions attended: present and late count as attended; excused and unmarked
 * sessions are left out. Null when nothing counts yet.
 */
export function attendancePercent(marks: readonly (AttendanceStatus | null | undefined)[]): number | null {
  const counted = marks.filter((m) => m === "present" || m === "late" || m === "absent");
  if (!counted.length) return null;
  return round((counted.filter((m) => m !== "absent").length / counted.length) * 100, 2);
}

/** Likert 1..5 → percent (SPEC rule 5). */
export const likertPercent = (n: number) => (n / 5) * 100;

/**
 * Weighted average of criterion percents = achieved percent (SPEC rule 5). The attendance
 * criterion uses the attendance percent; manual ones their Likert score. Null while any is missing.
 */
export function achievedPercent(
  criteria: readonly RunCriterion[],
  scores: Readonly<Record<string, number | undefined>>,
  attendance: number | null,
): number | null {
  let sum = 0;
  let weights = 0;
  for (const c of criteria) {
    const p =
      c.source === "attendance" ? attendance : scores[c.key] != null ? likertPercent(scores[c.key]!) : null;
    if (p === null) return null;
    sum += p * c.weight;
    weights += c.weight;
  }
  return weights ? round(sum / weights, 2) : null;
}

/** Criteria still without a value for a person (for «نمره‌ی ناقص» messages). */
export const missingCriteria = (
  criteria: readonly RunCriterion[],
  scores: Readonly<Record<string, number | undefined>>,
  attendance: number | null,
) => criteria.filter((c) => (c.source === "attendance" ? attendance === null : scores[c.key] == null));

/**
 * Learning hours earned: with sessions, the hours of sessions attended (present / late);
 * without sessions, the course hours when passed and zero otherwise.
 */
export function earnedHours(
  sessions: readonly { hours: number; mark: AttendanceStatus | null | undefined }[],
  courseHours: number,
  passed: boolean,
): number {
  if (!sessions.length) return passed ? courseHours : 0;
  return round(
    sessions.filter((s) => s.mark === "present" || s.mark === "late").reduce((a, s) => a + s.hours, 0),
    1,
  );
}

/** Reads a stored scores object, keeping only 1..5 integers of known keys. */
export function cleanScores(raw: unknown, criteria: readonly RunCriterion[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const c of criteria) {
    const v = (raw as Record<string, unknown>)[c.key];
    if (c.source === "manual" && typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5)
      out[c.key] = v;
  }
  return out;
}

/** Reads a run's stored criteria snapshot. */
export function parseCriteria(raw: unknown): RunCriterion[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((c) =>
    c &&
    typeof c === "object" &&
    typeof c.key === "string" &&
    typeof c.label === "string" &&
    typeof c.weight === "number"
      ? [
          {
            key: c.key,
            label: c.label,
            weight: c.weight,
            source: c.source === "attendance" ? "attendance" : "manual",
          },
        ]
      : [],
  );
}
