import { describe, expect, it } from "vitest";
import { planStatusSchema } from "@/modules/development-plans/schema";
import {
  audienceFits,
  qualifies,
  recommendCourses,
  recommendationReason,
  statusFromEnrollment,
  type CourseInput,
  type ProfileInput,
} from "@/modules/development-plans/rules";

const LEVELS = [
  { title: "مقدماتی", minScore: 0 },
  { title: "متوسط", minScore: 40 },
  { title: "پیشرفته", minScore: 60 },
  { title: "خبره", minScore: 80 },
];
const p = (id: string, expected: number, consensus: number, scoring = "scored"): ProfileInput => ({
  competencyId: id,
  name: id,
  scoring,
  expectedScore: expected,
  consensusScore: consensus,
  levels: LEVELS,
});
const course = (id: string, comp: string, targetScore: number | null, weight = 1, extra: Partial<CourseInput> = {}): CourseInput => ({
  id,
  title: id,
  familyIds: [],
  levels: [],
  minGap: 20,
  targets: [{ competencyId: comp, targetScore, weight }],
  ...extra,
});
const run = (profile: ProfileInput[], courses: CourseInput[], passed: string[] = [], enrolled: string[] = []) =>
  recommendCourses({
    profile,
    courses,
    audience: { familyId: "F1", level: 2 },
    passedCourseIds: new Set(passed),
    enrolledCourseIds: new Set(enrolled),
    listFrom: 20,
  });

describe("gap threshold per course (D-918)", () => {
  it("a need is a scored competency with a positive gap", () => {
    expect(qualifies(p("a", 70, 49))).toBe(true);
    expect(qualifies(p("a", 70, 70))).toBe(false);
    expect(qualifies({ scoring: "scored", expectedScore: null, consensusScore: 30 })).toBe(false);
  });
  it("gate and descriptive competencies never qualify", () => {
    expect(qualifies(p("a", 90, 10, "gate"))).toBe(false);
    expect(qualifies(p("a", 90, 10, "descriptive"))).toBe(false);
  });
  it("with «حداقل گپ» 20: gap 21 gets the course, gap 20 does not", () => {
    const needs = run([p("a", 70, 49), p("b", 70, 50)], [course("C1", "a", 75), course("C2", "b", 75)]);
    expect(needs.map((n) => n.competencyId)).toEqual(["a"]);
    expect(needs[0]!.suggestions.map((s) => [s.courseId, s.minGap])).toEqual([["C1", 20]]);
  });
  it("each course uses its own threshold", () => {
    const courses = [course("low", "a", 70, 1, { minGap: 10 }), course("high", "a", 70, 1, { minGap: 30 })];
    const [n] = run([p("a", 70, 45)], courses); // gap 25
    expect(n!.suggestions.map((s) => s.courseId)).toEqual(["low"]);
    expect(n!.skipped.belowGap).toBe(1);
  });
  it("a gap no course targets is listed only above the catalogue's lowest threshold", () => {
    expect(run([p("a", 70, 50)], [])).toEqual([]); // gap 20, listFrom 20
    expect(run([p("a", 70, 49)], [])[0]!.status).toBe("no_course");
  });
});

describe("course matching", () => {
  it("checks the audience", () => {
    expect(audienceFits({ familyIds: [], levels: [] }, null)).toBe(true);
    expect(audienceFits({ familyIds: ["F1"], levels: [2] }, { familyId: "F1", level: 2 })).toBe(true);
    expect(audienceFits({ familyIds: ["F2"], levels: [] }, { familyId: "F1", level: 2 })).toBe(false);
    const [n] = run([p("a", 80, 45)], [course("C1", "a", 75, 1, { levels: [3] })]);
    expect(n!.status).toBe("no_course");
    expect(n!.skipped.audience).toBe(1);
  });
  it("is stepwise: only the nearest level above the current one", () => {
    // consensus 45 = متوسط; 55 is still متوسط, 70 = پیشرفته (next step), 90 = خبره (later step)
    const [n] = run(
      [p("a", 85, 45)],
      [course("same", "a", 55), course("next", "a", 70), course("later", "a", 90), course("none", "a", null)],
    );
    expect(n!.suggestions.map((s) => s.courseId)).toEqual(["next"]);
    expect(n!.skipped).toEqual({ belowGap: 0, audience: 0, noTarget: 1, notHigher: 1, laterStep: 1 });
    expect(n!.currentLevel).toBe("متوسط");
    expect(n!.suggestions[0]!.targetLevel).toBe("پیشرفته");
  });
  it("ranks by gap × weight", () => {
    const [n] = run([p("a", 80, 45)], [course("light", "a", 70, 1), course("heavy", "a", 75, 3)]);
    expect(n!.suggestions.map((s) => [s.courseId, s.rank])).toEqual([
      ["heavy", 105],
      ["light", 35],
    ]);
  });
  it("never re-suggests a passed or currently enrolled course", () => {
    const courses = [course("P", "a", 70), course("E", "a", 70), course("N", "a", 70)];
    const [n] = run([p("a", 80, 45)], courses, ["P"], ["E"]);
    expect(n!.suggestions.map((s) => s.courseId)).toEqual(["N"]);
    const [m] = run([p("a", 80, 45)], courses.slice(0, 2), ["P"], ["E"]);
    expect(m!.status).toBe("taken");
    expect(m!.taken.map((t) => t.reason)).toEqual(["passed", "enrolled"]);
  });
  it("reports a gap without a fitting course", () => {
    const [n] = run([p("a", 80, 45)], []);
    expect(n).toMatchObject({ status: "no_course", gap: 35, suggestions: [] });
  });
});

describe("reason, statuses, actions", () => {
  it("hides numbers without assessment access", () => {
    expect(recommendationReason({ competency: "برنامه‌ریزی", gap: 24, withScores: false })).toBe(
      "برای توسعه‌ی «برنامه‌ریزی»",
    );
    expect(recommendationReason({ competency: "برنامه‌ریزی", gap: 24, withScores: true })).toBe(
      "برای کاهش گپ ۲۴ در «برنامه‌ریزی»",
    );
  });
  it("derives the item status from the enrollment", () => {
    expect(statusFromEnrollment("passed")).toBe("done");
    expect(statusFromEnrollment("registered")).toBe("in_progress");
    expect(statusFromEnrollment("in_progress")).toBe("in_progress");
    expect(statusFromEnrollment("failed")).toBe("approved");
    expect(statusFromEnrollment("withdrawn")).toBe("approved");
  });
  it("requires a reason to reject and a target to convert", () => {
    expect(planStatusSchema.safeParse({ action: "reject" }).success).toBe(false);
    expect(planStatusSchema.safeParse({ action: "reject", note: "نیاز نیست" }).success).toBe(true);
    expect(planStatusSchema.safeParse({ action: "convert", actionType: "course" }).success).toBe(false);
    expect(planStatusSchema.safeParse({ action: "convert", actionType: "coaching" }).success).toBe(true);
  });
});
