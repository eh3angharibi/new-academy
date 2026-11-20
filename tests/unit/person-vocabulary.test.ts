import { describe, expect, it } from "vitest";
import {
  PERSON_VOCABULARY_KINDS,
  vocabularyHref,
  vocabularyKindByKey,
  vocabularyKindByPath,
  vocabularyParentKind,
} from "@/modules/person-vocabulary/kinds";
import { personVocabularySchema } from "@/modules/person-vocabulary/schema";

describe("person vocabulary kinds", () => {
  it("has ten kinds (SPEC 5.3, target year/university replaced by province/county) with unique keys and paths", () => {
    expect(PERSON_VOCABULARY_KINDS).toHaveLength(10);
    expect(new Set(PERSON_VOCABULARY_KINDS.map((k) => k.key)).size).toBe(10);
    expect(new Set(PERSON_VOCABULARY_KINDS.map((k) => k.path)).size).toBe(10);
    for (const k of PERSON_VOCABULARY_KINDS) {
      expect(k.key).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(k.path).toMatch(/^[a-z][a-z-]*$/);
    }
  });

  it("resolves by key and path", () => {
    expect(vocabularyKindByPath("genders")?.key).toBe("gender");
    expect(vocabularyKindByKey("marital_status")?.path).toBe("marital-statuses");
    expect(vocabularyKindByPath("ghost")).toBeUndefined();
    expect(vocabularyParentKind(vocabularyKindByKey("county")!)?.key).toBe("province");
    expect(vocabularyParentKind(vocabularyKindByKey("province")!)).toBeUndefined();
    expect(vocabularyHref(vocabularyKindByKey("gender")!, "abc", "edit")).toBe(
      "/admin/person-vocabulary/genders/abc/edit",
    );
  });

  it("validates input with Persian digits and defaults", () => {
    expect(personVocabularySchema.parse({ kind: "gender", name: " زن ", sortOrder: "۳" })).toEqual({
      kind: "gender",
      name: "زن",
      parentId: null,
      sortOrder: 3,
      isActive: true,
    });
    expect(personVocabularySchema.safeParse({ kind: "gender", name: "x".repeat(151) }).success).toBe(false);
  });
});
