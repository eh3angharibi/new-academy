/**
 * Pure rules of learning paths and plan targets (D-908, D-912). Client-safe; unit-tested.
 */
import { round } from "@/lib/normalize";

export type PathStepLite = { courseId: string; stage: number; isRequired: boolean };
export type PathScope = { familyId: string | null; levels: number[] };
export type Seat = { familyId: string; level: number };

/** True when a person on `seat` follows the path. */
export const pathCovers = (p: PathScope, seat: Seat | undefined) =>
  !!seat &&
  (p.familyId === null || p.familyId === seat.familyId) &&
  (!p.levels.length || p.levels.includes(seat.level));

export type PathProgress = {
  /** Required courses passed ÷ required courses, 0..100. */
  percent: number;
  requiredDone: number;
  requiredTotal: number;
  /** First stage with a required course not passed; null = path complete. */
  currentStage: number | null;
  /** Courses (required first) of the current stage still to pass. */
  next: string[];
};

/** A person's progress on a path, from the courses they have passed. */
export function pathProgress(steps: readonly PathStepLite[], passed: ReadonlySet<string>): PathProgress {
  const required = steps.filter((s) => s.isRequired);
  const done = required.filter((s) => passed.has(s.courseId)).length;
  const open = required.filter((s) => !passed.has(s.courseId)).map((s) => s.stage);
  const currentStage = open.length ? Math.min(...open) : null;
  const next =
    currentStage === null
      ? []
      : steps
          .filter((s) => s.stage === currentStage && !passed.has(s.courseId))
          .sort((a, b) => Number(b.isRequired) - Number(a.isRequired))
          .map((s) => s.courseId);
  return {
    percent: required.length ? round((done / required.length) * 100, 0) : 100,
    requiredDone: done,
    requiredTotal: required.length,
    currentStage,
    next,
  };
}

/** Required courses of earlier stages that a person has not passed before taking `courseId`. */
export function missingPrerequisites(
  steps: readonly PathStepLite[],
  courseId: string,
  passed: ReadonlySet<string>,
): string[] {
  const step = steps.find((s) => s.courseId === courseId);
  if (!step) return [];
  return steps
    .filter((s) => s.isRequired && s.stage < step.stage && !passed.has(s.courseId))
    .map((s) => s.courseId);
}

/** Achievement of a target as a percent (null target = no target). */
export const achievement = (actual: number, target: number | null) =>
  target === null || target <= 0 ? null : round((actual / target) * 100, 0);

/** Traffic-light status of an achievement percent, scaled by how much of the year has passed. */
export function targetTone(
  percent: number | null,
  yearElapsed = 1,
): "success" | "warning" | "danger" | "neutral" {
  if (percent === null) return "neutral";
  const expected = Math.max(0.05, Math.min(1, yearElapsed)) * 100;
  if (percent >= expected * 0.9) return "success";
  if (percent >= expected * 0.6) return "warning";
  return "danger";
}

/** Share of a Jalali year that has passed on `now` (1 for past years, 0 for future ones). */
export function yearElapsed(year: number, currentYear: number, dayOfYear: number): number {
  if (year < currentYear) return 1;
  if (year > currentYear) return 0;
  return Math.min(1, dayOfYear / 365);
}

/** Runs needed for `people` participants at `size` per run (at least 1). */
export const runsFor = (people: number, size: number) => Math.max(1, Math.ceil(people / Math.max(1, size)));
