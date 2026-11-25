import { describe, expect, it } from "vitest";
import { certificateFit, developmentScore, jobFit, levelProgress, rank } from "@/modules/succession/rules";

describe("succession ranking (SPEC rule 7, D-1018)", () => {
  it("scores job fit", () => {
    expect(jobFit("p1", 2, { workPostId: "p1", level: 2 })).toBe(100);
    expect(jobFit("p1", 2, null)).toBe(40);
    expect(jobFit("p1", 1, { workPostId: "p2", level: 3 })).toBe(56);
  });

  it("measures progress up the level scale", () => {
    expect(levelProgress([3])).toBe(0);
    expect(levelProgress([3, 2])).toBeCloseTo(33.33, 1);
    expect(levelProgress([4, 3, 1])).toBe(100);
  });

  it("caps learning hours at 120", () => {
    expect(developmentScore(80, 240)).toBe(86);
    expect(developmentScore(null, 60)).toBe(15);
  });

  it("weights the total 30/30/20/20 and explains strong parts", () => {
    const r = rank({
      targetPostId: "p1",
      targetLevel: 2,
      current: { workPostId: "p2", level: 2 },
      assessmentScore: 90,
      learning: { averageScore: 100, hours: 120 },
      levelHistory: [3, 2],
    });
    expect(r.fit).toBe(100);
    expect(r.development).toBe(100);
    expect(r.career).toBeCloseTo(0.45 * 33.33 + 0.55 * 90, 1);
    expect(r.total).toBeCloseTo(0.3 * 100 + 0.3 * 90 + 0.2 * r.career + 0.2 * 100, 1);
    expect(r.reasons).toContain("نتیجه‌ی ارزیابی قوی");
  });

  it("offers certificates at the post's level or one below", () => {
    expect(certificateFit(2, 2)).toBe("same");
    expect(certificateFit(3, 2)).toBe("below");
    expect(certificateFit(1, 2)).toBeNull();
    expect(certificateFit(3, 1)).toBeNull();
  });
});
