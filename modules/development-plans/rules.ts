/**
 * Gap → course recommendation engine (step 8c, SPEC rule 4, D-913..D-915). Pure and client-safe:
 * the service loads the inputs, this decides. Unit-tested in tests/unit/development-plans.test.ts.
 */
import { toPersianDigits } from "@/lib/normalize";
import { levelFor, type ScaleBand } from "@/modules/rating-scales/levels";
import { DROPPED, type EnrollmentStatus } from "@/modules/learning-runs/kinds";
import type { PlanStatus } from "./kinds";

/** One competency of the basis profile (a finalized candidate's `assessment_profile_items`). */
export type ProfileInput = {
  competencyId: string;
  name: string;
  /** scored | gate | descriptive */
  scoring: string;
  expectedScore: number | null;
  consensusScore: number | null;
  /** Bands of the competency's rating scale (its own or the default). */
  levels: readonly ScaleBand[];
};

/** An active catalogue course with its audience and target competencies. */
export type CourseInput = {
  id: string;
  title: string;
  /** Empty = every job family. */
  familyIds: readonly string[];
  /** Empty = every management level. */
  levels: readonly number[];
  /** «حداقل گپ برای پیشنهاد» of the course: only a gap strictly above it qualifies (D-918). */
  minGap: number;
  targets: readonly { competencyId: string; targetScore: number | null; weight: number }[];
};

/** Job family and level the gap was measured against (the basis candidate's target seat, D-914). */
export type Audience = { familyId: string; level: number };

export type CourseRecommendation = {
  courseId: string;
  title: string;
  targetScore: number;
  targetLevel: string | null;
  weight: number;
  /** The course's gap threshold the gap exceeded. */
  minGap: number;
  /** gap × weight (D-915). */
  rank: number;
};

/** Why matching courses were left out — shown when a gap has no course, to fix the catalogue. */
export type SkipCounts = {
  /** The gap is not above the course's «حداقل گپ». */
  belowGap: number;
  /** Audience (family / level) does not include the person. */
  audience: number;
  /** No «تا نمره» for this competency, so the step cannot be checked. */
  noTarget: number;
  /** Target level not above the person's current level. */
  notHigher: number;
  /** Above the current level but not the nearest step. */
  laterStep: number;
};

export type GapNeed = {
  competencyId: string;
  name: string;
  expectedScore: number;
  consensusScore: number;
  gap: number;
  currentLevel: string | null;
  /**
   * suggested = at least one course · taken = every nearest-step course is already passed or the
   * person is enrolled in it · no_course = no active, fitting course in the catalogue.
   */
  status: "suggested" | "taken" | "no_course";
  suggestions: CourseRecommendation[];
  /** Nearest-step courses left out because the person passed or is enrolled in them. */
  taken: { courseId: string; title: string; reason: "passed" | "enrolled" }[];
  skipped: SkipCounts;
};

/** Gap = expected − consensus (> 0 = shortfall); null when either side is missing. */
export const gapOf = (expected: number | null, consensus: number | null) =>
  expected === null || consensus === null ? null : expected - consensus;

/**
 * A development need: a scored competency with a positive gap. Whether it gets a course is
 * decided per course by its «حداقل گپ» (D-918); gate and descriptive never qualify.
 */
export const qualifies = (p: Pick<ProfileInput, "scoring" | "expectedScore" | "consensusScore">) =>
  p.scoring === "scored" && (gapOf(p.expectedScore, p.consensusScore) ?? 0) > 0;

/** Position of a score on the scale: band index, or the score itself when the scale has no bands. */
function stepOf(levels: readonly ScaleBand[], score: number) {
  if (!levels.length) return score;
  const band = levelFor(levels, score);
  return band ? [...levels].sort((a, b) => a.minScore - b.minScore).indexOf(band) : -1;
}

export const audienceFits = (c: Pick<CourseInput, "familyIds" | "levels">, a: Audience | null) =>
  (!c.familyIds.length || (a !== null && c.familyIds.includes(a.familyId))) &&
  (!c.levels.length || (a !== null && c.levels.includes(a.level)));

/**
 * For every scored competency of the profile with a positive gap: the active courses that target
 * it, fit the person's audience, whose «حداقل گپ» the gap exceeds (D-918) and that cover the
 * **nearest step** above the current level (D-915), without courses the person passed or is
 * enrolled in, ranked by gap × weight. Gate and descriptive competencies never get a course.
 * A gap at or below the «حداقل گپ» of every course that targets it is not a need of this flow;
 * a gap no course targets is listed («دوره‌ی متناسب موجود نیست») only above `listFrom` — the
 * lowest «حداقل گپ» of the active catalogue — so tiny gaps do not flood the list.
 */
export function recommendCourses(input: {
  profile: readonly ProfileInput[];
  courses: readonly CourseInput[];
  audience: Audience | null;
  passedCourseIds: ReadonlySet<string>;
  enrolledCourseIds: ReadonlySet<string>;
  listFrom: number;
}): GapNeed[] {
  const needs: GapNeed[] = [];
  for (const p of input.profile) {
    if (!qualifies(p)) continue;
    const consensus = p.consensusScore!;
    const gap = p.expectedScore! - consensus;
    const current = stepOf(p.levels, consensus);
    const skipped: SkipCounts = { belowGap: 0, audience: 0, noTarget: 0, notHigher: 0, laterStep: 0 };
    const eligible: (CourseRecommendation & { step: number })[] = [];
    for (const c of input.courses) {
      const t = c.targets.find((x) => x.competencyId === p.competencyId);
      if (!t) continue;
      if (gap <= c.minGap) skipped.belowGap++;
      else if (!audienceFits(c, input.audience)) skipped.audience++;
      else if (t.targetScore === null) skipped.noTarget++;
      else {
        const step = stepOf(p.levels, t.targetScore);
        if (t.targetScore <= consensus || step <= current) skipped.notHigher++;
        else
          eligible.push({
            courseId: c.id,
            title: c.title,
            targetScore: t.targetScore,
            targetLevel: levelFor(p.levels, t.targetScore)?.title ?? null,
            weight: t.weight,
            minGap: c.minGap,
            rank: gap * t.weight,
            step,
          });
      }
    }
    const nearest = Math.min(...eligible.map((e) => e.step));
    const step = eligible.filter((e) => e.step === nearest);
    skipped.laterStep = eligible.length - step.length;
    const taken: GapNeed["taken"] = step.flatMap((e): GapNeed["taken"] =>
      input.passedCourseIds.has(e.courseId)
        ? [{ courseId: e.courseId, title: e.title, reason: "passed" }]
        : input.enrolledCourseIds.has(e.courseId)
          ? [{ courseId: e.courseId, title: e.title, reason: "enrolled" }]
          : [],
    );
    const suggestions = step
      .filter((e) => !taken.some((t) => t.courseId === e.courseId))
      .sort((a, b) => b.rank - a.rank || a.targetScore - b.targetScore || a.title.localeCompare(b.title, "fa"))
      .map(({ step: _s, ...r }) => r);
    const targeted = input.courses.some((c) => c.targets.some((x) => x.competencyId === p.competencyId));
    const onlyBelow = skipped.belowGap > 0 && skipped.belowGap === Object.values(skipped).reduce((s, v) => s + v, 0);
    // Below every course's threshold → not a need of this flow; untargeted gaps show only above
    // the lowest threshold of the catalogue (a catalogue gap worth fixing).
    if (onlyBelow && !eligible.length) continue;
    if (!targeted && gap <= input.listFrom) continue;
    needs.push({
      competencyId: p.competencyId,
      name: p.name,
      expectedScore: p.expectedScore!,
      consensusScore: consensus,
      gap,
      currentLevel: levelFor(p.levels, consensus)?.title ?? null,
      status: suggestions.length ? "suggested" : taken.length ? "taken" : "no_course",
      suggestions,
      taken,
      skipped,
    });
  }
  return needs.sort((a, b) => b.gap - a.gap || a.name.localeCompare(b.name, "fa"));
}

/**
 * The human-readable reason of a recommendation. Gap numbers and levels are assessment results,
 * so they appear only for readers with assessment access (`withScores`, D-916).
 */
export function recommendationReason(r: {
  competency: string;
  gap: number;
  currentLevel?: string | null;
  targetLevel?: string | null;
  withScores: boolean;
}) {
  if (!r.withScores) return `برای توسعه‌ی «${r.competency}»`;
  const step =
    r.currentLevel && r.targetLevel ? ` (از سطح ${r.currentLevel} به ${r.targetLevel})` : "";
  return `برای کاهش گپ ${toPersianDigits(r.gap)} در «${r.competency}»${step}`;
}

/**
 * IDP status that follows from the linked enrollment (D-917): passed → done; registered / in
 * progress → in progress; failed, withdrawn or absent → back to approved (enrol again).
 */
export function statusFromEnrollment(status: string): PlanStatus {
  if (status === "passed") return "done";
  if (status === "failed" || DROPPED.includes(status as EnrollmentStatus)) return "approved";
  return "in_progress";
}
