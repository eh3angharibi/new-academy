/** Client-safe constants of «اتصال فرد و شغل». */
export const ASSIGNMENTS_HREF = "/admin/hr/assignments";
export const ASSIGNMENTS_API = "/api/admin/hr/assignments";
export const ASSIGNMENT_POSTS_API = `${ASSIGNMENTS_API}/posts`;

export const ASSIGNMENT_STATUSES = [
  { value: "current", label: "جاری", tone: "success" },
  { value: "future", label: "آینده", tone: "info" },
  { value: "ended", label: "پایان‌یافته", tone: "neutral" },
] as const;

export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]["value"];

export const assignmentStatusOf = (s: string) => ASSIGNMENT_STATUSES.find((x) => x.value === s)!;

/** Status of a [from, to] period on `today` (all «YYYY-MM-DD»; `to` null = open-ended). */
export function periodStatus(from: string, to: string | null, today: string): AssignmentStatus {
  if (from > today) return "future";
  if (to !== null && to < today) return "ended";
  return "current";
}

/** Inclusive periods overlap (null end = open-ended). */
export function periodsOverlap(
  a: { from: string; to: string | null },
  b: { from: string; to: string | null },
): boolean {
  return a.from <= (b.to ?? "9999-12-31") && b.from <= (a.to ?? "9999-12-31");
}

type Period = { from: string; to: string | null };

/** Most of `periods` that hold on any single day of `within` (the busiest day of a seat). */
export function maxConcurrent(periods: Period[], within: Period): number {
  const inside = periods.filter((p) => periodsOverlap(p, within));
  // The count only rises at a start, so the busiest day is `within.from` or a start inside it.
  const days = [within.from, ...inside.map((p) => p.from).filter((d) => d > within.from)];
  const day = (d: string) => ({ from: d, to: d });
  return Math.max(0, ...days.map((d) => inside.filter((p) => periodsOverlap(p, day(d))).length));
}
