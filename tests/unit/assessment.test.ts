import { describe, expect, it } from "vitest";
import { computeResults, rawSummary, type ResultItem } from "@/modules/assessment-ratings/results";
import { centerQualityOf, reviewTotals } from "@/modules/center-reviews/quality";
import { centerSchema } from "@/modules/assessment-centers/schema";
import { pickModel, scopesCollide } from "@/modules/competency-models/rules";
import { competencyModelSchema } from "@/modules/competency-models/schema";
import { bandsWithMax, levelFor } from "@/modules/rating-scales/levels";
import { ratingScaleSchema } from "@/modules/rating-scales/schema";

const ID = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const FAMILY = "11111111-1111-4111-8111-111111111111";
const PATH = "22222222-2222-4222-8222-222222222222";

describe("rating scale bands (D-801)", () => {
  const levels = [
    { title: "متوسط", minScore: 40 },
    { title: "مقدماتی", minScore: 0 },
    { title: "خبره", minScore: 80 },
    { title: "پیشرفته", minScore: 60 },
  ];

  it("gives every score exactly one level, bands sorted with their upper bound", () => {
    expect(levelFor(levels, 0)?.title).toBe("مقدماتی");
    expect(levelFor(levels, 39.9)?.title).toBe("مقدماتی");
    expect(levelFor(levels, 40)?.title).toBe("متوسط");
    expect(levelFor(levels, 100)?.title).toBe("خبره");
    expect(levelFor(levels, null)).toBeNull();
    expect(bandsWithMax(levels).map((l) => [l.minScore, l.maxScore])).toEqual([
      [0, 40],
      [40, 60],
      [60, 80],
      [80, 100],
    ]);
  });

  it("requires a band from 0 and distinct floors", () => {
    const base = {
      name: "مقیاس",
      levels: [
        { title: "الف", minScore: "0" },
        { title: "ب", minScore: "50" },
      ],
    };
    expect(ratingScaleSchema.safeParse(base).success).toBe(true);
    expect(
      ratingScaleSchema.safeParse({
        ...base,
        levels: [
          { title: "الف", minScore: "10" },
          { title: "ب", minScore: "50" },
        ],
      }).success,
    ).toBe(false);
    expect(
      ratingScaleSchema.safeParse({
        ...base,
        levels: [
          { title: "الف", minScore: "0" },
          { title: "ب", minScore: "0" },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("competency model choice (D-804, D-805)", () => {
  const general = { id: "general", familyId: null, levels: [], entryPathId: null };
  const family = { id: "family", familyId: FAMILY, levels: [], entryPathId: null };
  const familyMid = { id: "familyMid", familyId: FAMILY, levels: [2], entryPathId: null };
  const path = { id: "path", familyId: null, levels: [], entryPathId: PATH };
  const all = [general, family, familyMid, path];

  it("picks the most specific approved model: entry path > family > explicit levels", () => {
    expect(pickModel(all, { familyId: FAMILY, level: 2 })?.id).toBe("familyMid");
    expect(pickModel(all, { familyId: FAMILY, level: 3 })?.id).toBe("family");
    expect(pickModel(all, { familyId: "other", level: 1 })?.id).toBe("general");
    expect(pickModel(all, { familyId: FAMILY, level: 2, entryPathId: PATH })?.id).toBe("path");
    expect(pickModel([family], { familyId: "other", level: 1 })).toBeNull();
  });

  it("flags two approved models competing for the same seat", () => {
    expect(scopesCollide(family, familyMid)).toBe(true);
    expect(scopesCollide(familyMid, { ...familyMid, levels: [3] })).toBe(false);
    expect(scopesCollide(general, path)).toBe(false);
  });

  it("rejects a competency listed twice", () => {
    const item = { competencyId: ID, expectedScore: "60" };
    expect(competencyModelSchema.safeParse({ name: "مدل", items: [item] }).success).toBe(true);
    expect(competencyModelSchema.safeParse({ name: "مدل", items: [item, item] }).success).toBe(false);
  });
});

describe("integration results (D-811)", () => {
  const item = (o: Partial<ResultItem>): ResultItem => ({
    category: "general",
    scoring: "scored",
    weight: 1,
    consensusScore: null,
    passed: null,
    ...o,
  });

  it("weights centre and psychology like the old report (67 and 70 → 68.2 at 60/40)", () => {
    const r = computeResults(
      [
        item({ consensusScore: 60 }),
        item({ category: "specialized", consensusScore: 74 }),
        item({ category: "psychological", consensusScore: 70 }),
        item({ category: "psychological", scoring: "descriptive", consensusScore: 10 }),
      ],
      { centerWeight: 60, psychologyWeight: 40 },
    );
    expect(r).toEqual({ centerScore: 67, psychologyScore: 70, finalScore: 68.2, gatePassed: null });
  });

  it("uses item weights, lets one group stand alone and fails on any failed gate", () => {
    const r = computeResults(
      [
        item({ consensusScore: 50, weight: 3 }),
        item({ consensusScore: 90, weight: 1 }),
        item({ category: "psychological", scoring: "gate", passed: true }),
        item({ category: "psychological", scoring: "gate", passed: false }),
      ],
      { centerWeight: 60, psychologyWeight: 40 },
    );
    expect(r.centerScore).toBe(60);
    expect(r.psychologyScore).toBeNull();
    expect(r.finalScore).toBe(60);
    expect(r.gatePassed).toBe(false);
  });

  it("summarises raw ratings", () => {
    expect(
      rawSummary([
        { score: 50, passed: null },
        { score: 65, passed: null },
        { score: null, passed: true },
        { score: null, passed: false },
      ]),
    ).toEqual({ average: 57.5, passVotes: 1, failVotes: 1 });
  });
});

describe("centre quality (D-809)", () => {
  it("is satisfactory at 60% of the maximum (36 of 60)", () => {
    const six = (s: number) => Array.from({ length: 6 }, () => ({ score: s, maxScore: 10 }));
    expect(reviewTotals(six(6))).toEqual({ total: 36, max: 60, percent: 60, satisfactory: true });
    expect(reviewTotals(six(5)).satisfactory).toBe(false);
    expect(reviewTotals([]).percent).toBeNull();
    expect(centerQualityOf([six(6), six(8)])).toEqual({ reviews: 2, percent: 70, satisfactory: true });
  });

  it("requires weights summing to 100 and a reason to cancel a centre", () => {
    const base = { code: "AC-1", title: "کانون", entryPathId: ID };
    expect(centerSchema.safeParse(base).success).toBe(true);
    expect(centerSchema.safeParse({ ...base, centerWeight: "70", psychologyWeight: "40" }).success).toBe(
      false,
    );
    expect(centerSchema.safeParse({ ...base, status: "cancelled" }).success).toBe(false);
  });
});
