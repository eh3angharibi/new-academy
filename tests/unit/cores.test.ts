import { describe, expect, it } from "vitest";
import { coreCovers, coreLevelLabel, defaultCoreTitle } from "@/modules/cores/kinds";
import { proposalSchema } from "@/modules/cores/schema";

const ID = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

describe("expert cores (D-1002, D-1013)", () => {
  it("covers every level when the core has none, otherwise only its own", () => {
    expect(coreCovers(null, 2)).toBe(true);
    expect(coreCovers(2, 2)).toBe(true);
    expect(coreCovers(1, 2)).toBe(false);
  });

  it("names cores by family and level", () => {
    expect(defaultCoreTitle("مالی", null)).toBe("هسته‌ی تخصصی مالی");
    expect(defaultCoreTitle("مالی", 1)).toBe("هسته‌ی تخصصی مالی — سطح ارشد");
    expect(coreLevelLabel(null)).toBe("همه‌ی سطوح");
  });

  it("requires a decision for an approved proposal (D-1015)", () => {
    const base = { coreId: ID, title: "بهبود فرایند بودجه", raisedOn: "1405/02/01" };
    expect(proposalSchema.safeParse({ ...base, status: "approved" }).success).toBe(false);
    expect(proposalSchema.safeParse({ ...base, status: "approved", decisionId: ID }).success).toBe(true);
    expect(proposalSchema.safeParse({ ...base, status: "submitted" }).success).toBe(true);
  });
});
