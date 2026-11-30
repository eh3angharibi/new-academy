import { describe, expect, it } from "vitest";
import { defaultPermissionsFor, panelsFor, VIEWER_PERMISSION_KEYS } from "@/lib/permissions";

describe("personal-panel permissions (D-1702, D-1706, D-1906)", () => {
  it("gives the viewer role every section of the personal panel", () => {
    expect(defaultPermissionsFor("viewer").sort()).toEqual(
      [
        "viewer.contact",
        "viewer.content",
        "viewer.feedback",
        "viewer.learning",
        "viewer.organizing",
        "viewer.panel",
        "viewer.report_card",
      ].sort(),
    );
    expect(VIEWER_PERMISSION_KEYS).toHaveLength(7);
  });

  it("keeps the inbox and the feedback report out of the holding/company admin defaults", () => {
    for (const role of ["holding_admin", "company_admin"]) {
      const keys = defaultPermissionsFor(role);
      expect(keys).not.toContain("admin.center_inbox");
      expect(keys).not.toContain("admin.system_feedback");
      expect(keys.some((k) => k.startsWith("viewer."))).toBe(false);
    }
  });

  it("opens the personal panel only with viewer.panel", () => {
    expect(panelsFor(new Set(["viewer.report_card"]))).toEqual([]);
    expect(panelsFor(new Set(["viewer.panel"]))).toEqual(["viewer"]);
  });
});
