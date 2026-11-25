import { describe, expect, it } from "vitest";
import { zUrl } from "@/lib/zod";
import { DEFAULT_CRITERIA, weightShares } from "@/modules/learning-courses/kinds";
import { learningCourseSchema } from "@/modules/learning-courses/schema";
import {
  achievedPercent,
  attendancePercent,
  cleanScores,
  earnedHours,
  likertPercent,
  missingCriteria,
  parseCriteria,
  snapshotCriteria,
} from "@/modules/learning-runs/rules";
import {
  achievement,
  missingPrerequisites,
  pathCovers,
  pathProgress,
  runsFor,
  targetTone,
  yearElapsed,
} from "@/modules/learning-plans/rules";

const COMP = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

const base = {
  title: "تفکر راهبردی",
  learningType: "formal",
  delivery: "offline",
  durationHours: "۱۶٫۵",
  criteria: DEFAULT_CRITERIA.map((c) => ({ ...c, weight: String(c.weight) })),
};

describe("course catalogue (D-901, D-902)", () => {
  it("parses a form payload with Persian digits and defaults", () => {
    const v = learningCourseSchema.parse({ ...base, levels: ["2", "3"], familyIds: "" });
    expect(v.durationHours).toBe(16.5);
    expect(v.passThreshold).toBe(60);
    expect(v.levels).toEqual([2, 3]);
    expect(v.familyIds).toEqual([]);
    expect(v.competencies).toEqual([]);
  });

  it("rejects duplicate competencies, duplicate criteria and two attendance criteria", () => {
    const dupComp = learningCourseSchema.safeParse({
      ...base,
      competencies: [{ competencyId: COMP }, { competencyId: COMP }],
    });
    expect(dupComp.success).toBe(false);
    const twoAttendance = learningCourseSchema.safeParse({
      ...base,
      criteria: [
        { label: "حضور", weight: "50", source: "attendance" },
        { label: "حضور در کارگاه", weight: "50", source: "attendance" },
      ],
    });
    expect(twoAttendance.success).toBe(false);
    const dupLabel = learningCourseSchema.safeParse({
      ...base,
      criteria: [
        { label: "تکالیف", weight: "50" },
        { label: "تکالیف", weight: "50" },
      ],
    });
    expect(dupLabel.success).toBe(false);
    expect(learningCourseSchema.safeParse({ ...base, criteria: [] }).success).toBe(false);
  });

  it("computes criterion shares from weights", () => {
    expect(weightShares([25, 25, 25, 25])).toEqual([25, 25, 25, 25]);
    expect(weightShares([1, 3])).toEqual([25, 75]);
    expect(weightShares([])).toEqual([]);
  });

  it("accepts only http(s) links", () => {
    expect(zUrl().safeParse("https://example.com/a").success).toBe(true);
    expect(zUrl().safeParse("javascript:alert(1)").success).toBe(false);
    expect(zUrl().safeParse("example.com").success).toBe(false);
  });
});

describe("course run scoring (D-905)", () => {
  const criteria = snapshotCriteria([
    { label: "مشارکت", weight: 25, source: "attendance" },
    { label: "تکالیف", weight: 25, source: "manual" },
    { label: "منتور", weight: 50, source: "manual" },
  ]);

  it("snapshots criteria with stable keys", () => {
    expect(criteria.map((c) => c.key)).toEqual(["c1", "c2", "c3"]);
    expect(parseCriteria(JSON.parse(JSON.stringify(criteria)))).toEqual(criteria);
  });

  it("counts present and late, leaves out excused and unmarked sessions", () => {
    expect(attendancePercent(["present", "late", "absent", "excused", null])).toBe(66.67);
    expect(attendancePercent(["excused", undefined])).toBeNull();
  });

  it("weights Likert percents and attendance; null while a value is missing", () => {
    // 25×80 + 25×(4/5·100) + 50×(3/5·100) = 2000 + 2000 + 3000 → 70
    expect(achievedPercent(criteria, { c2: 4, c3: 3 }, 80)).toBe(70);
    expect(achievedPercent(criteria, { c2: 4 }, 80)).toBeNull();
    expect(achievedPercent(criteria, { c2: 4, c3: 3 }, null)).toBeNull();
    expect(missingCriteria(criteria, { c2: 4 }, null).map((c) => c.label)).toEqual(["مشارکت", "منتور"]);
    expect(likertPercent(5)).toBe(100);
  });

  it("earns attended session hours, or the course hours when passed without sessions", () => {
    const sessions = [
      { hours: 4, mark: "present" as const },
      { hours: 4, mark: "late" as const },
      { hours: 3.5, mark: "absent" as const },
    ];
    expect(earnedHours(sessions, 16, false)).toBe(8);
    expect(earnedHours([], 16, true)).toBe(16);
    expect(earnedHours([], 16, false)).toBe(0);
  });

  it("keeps only 1..5 scores of manual criteria", () => {
    expect(cleanScores({ c1: 5, c2: 4, c3: 9, x: 2 }, criteria)).toEqual({ c2: 4 });
  });
});

describe("learning paths and plan targets (D-908, D-912)", () => {
  const steps = [
    { courseId: "a", stage: 1, isRequired: true },
    { courseId: "b", stage: 1, isRequired: false },
    { courseId: "c", stage: 2, isRequired: true },
    { courseId: "d", stage: 3, isRequired: true },
  ];

  it("computes progress, current stage and next courses", () => {
    expect(pathProgress(steps, new Set())).toMatchObject({ percent: 0, currentStage: 1, next: ["a", "b"] });
    expect(pathProgress(steps, new Set(["a"]))).toMatchObject({ percent: 33, currentStage: 2, next: ["c"] });
    expect(pathProgress(steps, new Set(["a", "c", "d"]))).toMatchObject({
      percent: 100,
      currentStage: null,
      next: [],
    });
  });

  it("lists required courses of earlier stages as missing prerequisites", () => {
    expect(missingPrerequisites(steps, "d", new Set(["a"]))).toEqual(["c"]);
    expect(missingPrerequisites(steps, "c", new Set(["a"]))).toEqual([]);
    expect(missingPrerequisites(steps, "x", new Set())).toEqual([]);
  });

  it("matches a seat to a path scope", () => {
    expect(pathCovers({ familyId: null, levels: [] }, { familyId: "f", level: 2 })).toBe(true);
    expect(pathCovers({ familyId: "f", levels: [1] }, { familyId: "f", level: 2 })).toBe(false);
    expect(pathCovers({ familyId: null, levels: [] }, undefined)).toBe(false);
  });

  it("judges achievement pro rata to the year elapsed", () => {
    expect(achievement(30, 40)).toBe(75);
    expect(achievement(5, null)).toBeNull();
    expect(targetTone(75, 1)).toBe("warning");
    expect(targetTone(48, 0.5)).toBe("success");
    expect(targetTone(10, 0.5)).toBe("danger");
    expect(yearElapsed(1404, 1405, 100)).toBe(1);
    expect(yearElapsed(1406, 1405, 100)).toBe(0);
    expect(runsFor(51, 25)).toBe(3);
    expect(runsFor(0, 25)).toBe(1);
  });
});
