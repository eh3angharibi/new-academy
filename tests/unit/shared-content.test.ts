import { describe, expect, it } from "vitest";
import {
  ANONYMOUS_VIEWER,
  canSee,
  hasAudience,
  type Audience,
  type ContentViewer,
} from "@/modules/shared-content/audience";
import { CONTENT_ACTIONS } from "@/modules/shared-content/kinds";
import { contentSchema } from "@/modules/shared-content/schema";

const none: Audience = { all: false, unitIds: [], familyIds: [], levels: [], personIds: [], coreIds: [] };
const viewer: ContentViewer = {
  personId: "p1",
  unitIds: new Set(["company-a", "holding-x"]),
  familyId: "finance",
  level: 2,
  coreIds: new Set(["core-1"]),
};

describe("content audience rule (D-1903)", () => {
  it("needs an explicit audience", () => {
    expect(hasAudience(none)).toBe(false);
    expect(hasAudience({ ...none, levels: [1] })).toBe(true);
    expect(canSee(none, viewer)).toBe(false);
  });

  it("shows «همه» even to unlinked accounts, and nothing targeted", () => {
    expect(canSee({ ...none, all: true }, ANONYMOUS_VIEWER)).toBe(true);
    expect(canSee({ ...none, unitIds: ["holding-x"] }, ANONYMOUS_VIEWER)).toBe(false);
    expect(canSee({ ...none, personIds: ["p1"] }, { ...ANONYMOUS_VIEWER })).toBe(false);
  });

  it("matches a holding for people in its companies", () => {
    expect(canSee({ ...none, unitIds: ["holding-x"] }, viewer)).toBe(true);
    expect(canSee({ ...none, unitIds: ["holding-y"] }, viewer)).toBe(false);
  });

  it("ORs values within a filter and ANDs filled filters", () => {
    expect(canSee({ ...none, familyIds: ["hr", "finance"] }, viewer)).toBe(true);
    expect(canSee({ ...none, unitIds: ["holding-x"], familyIds: ["finance"] }, viewer)).toBe(true);
    expect(canSee({ ...none, unitIds: ["holding-x"], familyIds: ["hr"] }, viewer)).toBe(false);
    expect(canSee({ ...none, familyIds: ["finance"], levels: [1] }, viewer)).toBe(false);
  });

  it("gives named people and active core members direct access", () => {
    expect(canSee({ ...none, unitIds: ["holding-y"], personIds: ["p1"] }, viewer)).toBe(true);
    expect(canSee({ ...none, unitIds: ["holding-y"], coreIds: ["core-1"] }, viewer)).toBe(true);
    expect(canSee({ ...none, coreIds: ["core-2"] }, viewer)).toBe(false);
  });
});

describe("content form and workflow (D-1901)", () => {
  it("splits tags on Persian and Latin commas", () => {
    const r = contentSchema.parse({ title: "نشریه‌ی داخلی", kind: "journal", tags: "مدیریت، مالی,  بودجه " });
    expect(r.tags).toEqual(["مدیریت", "مالی", "بودجه"]);
    expect(r.audienceAll).toBe(false);
  });

  it("rejects non-http links", () => {
    expect(
      contentSchema.safeParse({ title: "x", kind: "other", externalUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
  });

  it("allows only the documented transitions", () => {
    expect(CONTENT_ACTIONS.publish.from).toEqual(["draft"]);
    expect(CONTENT_ACTIONS.unpublish.to).toBe("draft");
    expect(CONTENT_ACTIONS.archive.from).toEqual(["draft", "published"]);
    expect(CONTENT_ACTIONS.restore.to).toBe("draft");
  });
});
