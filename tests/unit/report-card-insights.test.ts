import { describe, expect, it } from "vitest";
import { peerInsight } from "@/modules/report-card/insights";
import type { ProfileRow } from "@/modules/report-card/schema";

const row = (o: Partial<ProfileRow>): ProfileRow => ({
  competencyId: o.name ?? "x",
  name: "شایستگی",
  category: "general",
  categoryLabel: "عمومی",
  scoring: "scored",
  expectedScore: null,
  score: 60,
  passed: null,
  gap: null,
  level: null,
  note: null,
  average: 60,
  peers: 3,
  ...o,
});

describe("report-card insight (D-817)", () => {
  it("is «above» when the person beats the peer average by 5+ points", () => {
    const i = peerInsight([
      row({ name: "الف", score: 80, average: 70 }),
      row({ name: "ب", score: 60, average: 58 }),
    ])!;
    expect(i.verdict).toBe("above");
    expect(i.details.join(" ")).toContain("الف");
  });

  it("is «below» / «level» by the ±5 band", () => {
    expect(peerInsight([row({ score: 50, average: 60 })])!.verdict).toBe("below");
    expect(peerInsight([row({ score: 62, average: 60 })])!.verdict).toBe("level");
  });

  it("does not compare with an average made of the person’s own result only", () => {
    expect(peerInsight([row({ score: 70, average: 70, peers: 1 })])!.verdict).toBe("alone");
  });

  it("reports the shortfall against the expectation, and nothing for an empty group", () => {
    const i = peerInsight([row({ name: "مذاکره", score: 55, expectedScore: 70, gap: 15 })])!;
    expect(i.details.join(" ")).toContain("مذاکره");
    expect(peerInsight([])).toBeNull();
  });
});
