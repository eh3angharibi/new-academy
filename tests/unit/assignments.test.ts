import { describe, expect, it } from "vitest";
import { addDays, isoDate, todayDate } from "@/lib/date-fa";
import { maxConcurrent, periodStatus, periodsOverlap } from "@/modules/assignments/constants";
import { assignmentSchema } from "@/modules/assignments/schema";

const ID = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

describe("date-only helpers", () => {
  it("gives Tehran's calendar day, ISO strings and day arithmetic", () => {
    // 22:00 UTC on 2026-11-20 is already 2026-11-21 in Tehran (UTC+3:30).
    expect(isoDate(todayDate(new Date("2026-11-20T22:00:00Z")))).toBe("2026-11-21");
    expect(isoDate(addDays(new Date("2026-03-01T00:00:00Z"), -1))).toBe("2026-02-28");
    expect(isoDate(null)).toBeNull();
  });
});

describe("assignment periods", () => {
  it("classifies current, future and ended periods (end date inclusive)", () => {
    expect(periodStatus("2026-01-01", null, "2026-11-21")).toBe("current");
    expect(periodStatus("2026-01-01", "2026-11-21", "2026-11-21")).toBe("current");
    expect(periodStatus("2026-01-01", "2026-11-20", "2026-11-21")).toBe("ended");
    expect(periodStatus("2026-12-01", null, "2026-11-21")).toBe("future");
  });

  it("detects overlaps including open-ended and touching periods", () => {
    const a = { from: "2025-01-01", to: "2025-06-30" };
    expect(periodsOverlap(a, { from: "2025-06-30", to: null })).toBe(true);
    expect(periodsOverlap(a, { from: "2025-07-01", to: null })).toBe(false);
    expect(periodsOverlap({ from: "2024-01-01", to: null }, { from: "2030-01-01", to: "2030-02-01" })).toBe(
      true,
    );
  });

  it("counts the busiest day of a seat, not every overlapping holder", () => {
    const year = { from: "2025-01-01", to: "2025-12-31" };
    const spring = { from: "2025-03-21", to: "2025-06-21" };
    const autumn = { from: "2025-09-23", to: null };
    expect(maxConcurrent([], year)).toBe(0);
    expect(maxConcurrent([spring, autumn], year)).toBe(1);
    expect(maxConcurrent([spring, autumn, { from: "2024-01-01", to: null }], year)).toBe(2);
    expect(maxConcurrent([spring, { from: "2025-06-21", to: "2025-07-01" }], year)).toBe(2);
    expect(maxConcurrent([spring], { from: "2026-01-01", to: null })).toBe(0);
  });
});

describe("assignmentSchema", () => {
  it("parses Jalali dates and rejects an end before the start", () => {
    const v = assignmentSchema.parse({ personId: ID, workPostId: ID, effectiveFrom: "1405/01/01" });
    expect(isoDate(v.effectiveFrom)).toBe("2026-03-21");
    expect(v).toMatchObject({ isPrimary: true, effectiveTo: null, entryPathId: null, centerApproved: false });
    const bad = assignmentSchema.safeParse({
      personId: ID,
      workPostId: ID,
      effectiveFrom: "2026-05-01",
      effectiveTo: "2026-04-01",
    });
    expect(bad.success).toBe(false);
    expect(bad.error!.issues[0]!.path).toEqual(["effectiveTo"]);
  });
});
