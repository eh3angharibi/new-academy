import { describe, expect, it } from "vitest";
import { dateToJalali, jalaliToDate } from "@/lib/date-fa";
import { addJalaliYears, certNumber, certState, validityEnd } from "@/modules/certificates/kinds";
import {
  allowedActions,
  failedChecks,
  issueChecks,
  renewalStart,
  targetLevel,
  type SourceResult,
} from "@/modules/certificates/rules";
import { actionSchema } from "@/modules/certificates/schema";

const FAMILY = "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const j = (jy: number, jm: number, jd: number) => jalaliToDate({ jy, jm, jd });

const source = (over: Partial<SourceResult> = {}): SourceResult => ({
  finalized: true,
  gatePassed: true,
  recommendation: "appoint",
  recommendationLabel: "تأیید برای انتصاب",
  targetFamilyId: FAMILY,
  targetFamilyName: "مالی",
  targetLevel: 2,
  targetLevelLabel: "میانی",
  ...over,
});

describe("certificate validity (D-1010)", () => {
  it("lasts three years, inclusive of the issue day", () => {
    const end = dateToJalali(validityEnd(j(1402, 5, 10)));
    expect(end).toEqual({ jy: 1405, jm: 5, jd: 9 });
  });

  it("clamps 30 Esfand of a leap year to 29 Esfand", () => {
    expect(dateToJalali(addJalaliYears(j(1403, 12, 30), 1))).toEqual({ jy: 1404, jm: 12, jd: 29 });
  });

  it("numbers certificates by Jalali year", () => {
    expect(certNumber(1405, 7)).toBe("1405-0007");
  });

  it("shows a valid certificate past its end as expired", () => {
    expect(certState("valid", "2026-01-01", "2026-06-01")).toBe("expired");
    expect(certState("valid", "2026-12-01", "2026-06-01")).toBe("valid");
    expect(certState("revoked", "2026-01-01", "2026-06-01")).toBe("revoked");
  });

  it("renews from the day after the old end, or from the renewal day after a lapse", () => {
    const end = j(1405, 5, 9);
    expect(dateToJalali(renewalStart(end, j(1405, 3, 1)))).toEqual({ jy: 1405, jm: 5, jd: 10 });
    expect(dateToJalali(renewalStart(end, j(1405, 8, 1)))).toEqual({ jy: 1405, jm: 8, jd: 1 });
  });
});

describe("issue prerequisites (D-1006)", () => {
  const cert = { familyId: FAMILY, level: 2 };

  it("passes a finalized, recommended result for the same family and level", () => {
    expect(failedChecks(issueChecks(cert, source()))).toEqual([]);
  });

  it("fails without a result", () => {
    expect(failedChecks(issueChecks(cert, null)).map((c) => c.key)).toEqual(["result"]);
  });

  it("flags the gate, the recommendation and the seat", () => {
    const failed = issueChecks(
      cert,
      source({ gatePassed: false, recommendation: "develop", targetLevel: 3, finalized: false }),
    )
      .filter((c) => !c.ok)
      .map((c) => c.key);
    expect(failed).toEqual(["result", "gate", "recommendation", "seat"]);
  });

  it("does not fail an unmeasured gate", () => {
    expect(issueChecks(cert, source({ gatePassed: null })).find((c) => c.key === "gate")?.ok).toBe(true);
  });
});

describe("certificate actions (D-1005)", () => {
  it("offers level changes one step within 1..3", () => {
    expect(allowedActions("valid", 1)).toEqual(["renewed", "downgraded", "revoked"]);
    expect(allowedActions("valid", 3)).toEqual(["renewed", "upgraded", "revoked"]);
    expect(allowedActions("expired", 2)).toEqual(["renewed", "upgraded", "downgraded", "revoked"]);
    expect(allowedActions("pending", 2)).toEqual([]);
    expect(allowedActions("revoked", 2)).toEqual([]);
  });

  it("moves one level", () => {
    expect(targetLevel("upgraded", 3)).toBe(2);
    expect(targetLevel("downgraded", 2)).toBe(3);
  });

  it("requires a reason to revoke", () => {
    const base = { occurredAt: "1405/01/10", decisionId: FAMILY };
    expect(actionSchema.safeParse({ ...base, kind: "revoked" }).success).toBe(false);
    expect(actionSchema.safeParse({ ...base, kind: "revoked", reason: "تخلف" }).success).toBe(true);
    expect(actionSchema.safeParse({ ...base, kind: "renewed" }).success).toBe(true);
  });
});
