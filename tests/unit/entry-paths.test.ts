import { describe, expect, it } from "vitest";
import { ENTRY_KINDS, entryKindOf, kindsFor } from "@/modules/entry-paths/kinds";
import { entryPathSchema } from "@/modules/entry-paths/schema";

describe("entry kinds", () => {
  it("say which kinds lead to assessment and to learning", () => {
    expect(ENTRY_KINDS.map((k) => k.value)).toEqual(["talent", "appointment", "development"]);
    expect(kindsFor("assessment")).toEqual(["talent", "appointment"]);
    expect(kindsFor("learning")).toEqual(["talent", "development"]);
    expect(entryKindOf("development").label).toBe("توسعه و یادگیری");
  });
});

describe("entryPathSchema", () => {
  it("reads form values: empty selects, string levels, Jalali dates", () => {
    const v = entryPathSchema.parse({
      name: "چمران ۲",
      kind: "talent",
      familyIds: "",
      levels: ["1", "3"],
      startDate: "1404/07/01",
      endDate: "",
    });
    expect(v).toMatchObject({
      familyIds: [],
      levels: [1, 3],
      status: "running",
      endDate: null,
      isActive: true,
    });
    expect(v.startDate?.toISOString().slice(0, 10)).toBe("2025-09-23");
  });

  it("rejects an unknown kind and an end before the start", () => {
    expect(entryPathSchema.safeParse({ name: "x", kind: "other" }).success).toBe(false);
    const r = entryPathSchema.safeParse({
      name: "x",
      kind: "talent",
      startDate: "1404/02/01",
      endDate: "1404/01/31",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["endDate"]);
  });
});
