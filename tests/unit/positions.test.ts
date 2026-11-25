import { describe, expect, it } from "vitest";
import { isManagerialLevel, managementLevelLabel } from "@/modules/job-titles/levels";
import { jobTitleSchema } from "@/modules/job-titles/schema";
import { canNest, childKinds, defaultChildKind, kindHasField } from "@/modules/org-units/kinds";
import { orgUnitSchema } from "@/modules/org-units/schema";
import { workPostSchema } from "@/modules/work-posts/schema";

const ID = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

describe("org unit kinds", () => {
  it("allows only holdings and companies at the root", () => {
    expect(childKinds(null).map((k) => k.key)).toEqual(["holding", "company"]);
    expect(canNest("department", null)).toBe(false);
  });

  it("follows the holding → company → division → department → unit chain", () => {
    expect(canNest("company", "holding")).toBe(true);
    expect(canNest("company", "company")).toBe(true); // subsidiaries
    expect(canNest("division", "company")).toBe(true);
    expect(canNest("department", "division")).toBe(true);
    expect(canNest("unit", "department")).toBe(true);
    expect(canNest("holding", "company")).toBe(false);
    expect(canNest("division", "department")).toBe(false);
    expect(canNest("ghost", "holding")).toBe(false);
  });
});

describe("org unit defaults and attributes", () => {
  it("suggests the natural child kind and knows which kinds carry which fields", () => {
    expect([null, "holding", "company", "division", "department"].map(defaultChildKind)).toEqual([
      "holding",
      "company",
      "division",
      "department",
      "unit",
    ]);
    expect(kindHasField("holding", "domain")).toBe(true);
    expect(kindHasField("company", "province")).toBe(true);
    expect(kindHasField("company", "domain")).toBe(false);
    expect(kindHasField("division", "industry")).toBe(false);
  });

  it("accepts known scope/model values and turns empty ones into null", () => {
    const v = orgUnitSchema.parse({
      kind: "holding",
      name: "x",
      domain: "international",
      operatingModel: "",
    });
    expect(v).toMatchObject({ domain: "international", operatingModel: null, provinceId: null });
    expect(orgUnitSchema.safeParse({ kind: "holding", name: "x", domain: "کشوری" }).success).toBe(false);
  });
});

describe("management levels", () => {
  it("labels the fixed scale and marks managerial levels", () => {
    expect([1, 2, 3, 4].map(managementLevelLabel)).toEqual([
      "ارشد",
      "میانی",
      "پایه",
      "کارشناسی (غیرمدیریتی)",
    ]);
    expect([1, 2, 3, 4].map(isManagerialLevel)).toEqual([true, true, true, false]);
  });
});

describe("schemas", () => {
  it("parses job titles with Persian digits and rejects levels outside 1..4", () => {
    const t = jobTitleSchema.parse({
      name: " مدیر مالی ",
      familyId: ID,
      level: "۲",
      minExperienceYears: "۵",
    });
    expect(t).toMatchObject({ name: "مدیر مالی", level: 2, minExperienceYears: 5, isActive: true });
    expect(jobTitleSchema.safeParse({ name: "x", familyId: ID, level: 5 }).success).toBe(false);
    expect(jobTitleSchema.safeParse({ name: "x", familyId: "", level: 1 }).success).toBe(false);
  });

  it("defaults post capacity to 1 and requires a positive integer", () => {
    expect(workPostSchema.parse({ orgUnitId: ID, jobTitleId: ID })).toMatchObject({
      capacity: 1,
      isTarget: false,
      code: null,
    });
    expect(workPostSchema.parse({ orgUnitId: ID, jobTitleId: ID, capacity: "۲۰" }).capacity).toBe(20);
    expect(workPostSchema.safeParse({ orgUnitId: ID, jobTitleId: ID, capacity: 0 }).success).toBe(false);
    expect(workPostSchema.safeParse({ orgUnitId: ID, jobTitleId: ID, capacity: 1.5 }).success).toBe(false);
  });
});
