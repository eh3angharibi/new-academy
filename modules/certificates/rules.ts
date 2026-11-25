/**
 * Pure rules of certificates (D-1006, D-1010): issue prerequisites and what an action may do.
 * Client-safe and unit-tested.
 */
import type { CertAction, CertState } from "./kinds";

export type CertCheck = { key: string; label: string; ok: boolean; detail?: string };

/** The finalized assessment result a certificate rests on, as the rules need it. */
export type SourceResult = {
  finalized: boolean;
  gatePassed: boolean | null;
  recommendation: string | null;
  recommendationLabel: string | null;
  targetFamilyId: string;
  targetFamilyName: string;
  targetLevel: number;
  targetLevelLabel: string;
};

const GOOD_RECOMMENDATIONS = ["appoint", "conditional"];

/** Prerequisites of issuing a certificate for `familyId` × `level` (D-1006). */
export function issueChecks(
  cert: { familyId: string; level: number },
  source: SourceResult | null,
): CertCheck[] {
  if (!source) {
    return [
      {
        key: "result",
        label: "نتیجه‌ی نهایی‌شده‌ی کانون ارزیابی",
        ok: false,
        detail: "نتیجه‌ی کانونی به گواهینامه وصل نشده است",
      },
    ];
  }
  const sameSeat = source.targetFamilyId === cert.familyId && source.targetLevel === cert.level;
  return [
    {
      key: "result",
      label: "نتیجه‌ی نهایی‌شده‌ی کانون ارزیابی",
      ok: source.finalized,
      detail: source.finalized ? undefined : "نتیجه‌ی کانون هنوز نهایی نشده است",
    },
    {
      key: "gate",
      label: "قبولی در شایستگی‌های دروازه",
      ok: source.gatePassed !== false,
      detail:
        source.gatePassed === null
          ? "شایستگی دروازه سنجیده نشده است"
          : source.gatePassed
            ? undefined
            : "در دروازه رد شده است",
    },
    {
      key: "recommendation",
      label: "توصیه‌ی «تأیید برای انتصاب» یا «انتصاب مشروط»",
      ok: !!source.recommendation && GOOD_RECOMMENDATIONS.includes(source.recommendation),
      detail: source.recommendationLabel ? `توصیه: ${source.recommendationLabel}` : "توصیه‌ای ثبت نشده است",
    },
    {
      key: "seat",
      label: "سمت هدف کانون هم‌گروه و هم‌سطح با گواهینامه",
      ok: sameSeat,
      detail: `سمت هدف: ${source.targetFamilyName} · ${source.targetLevelLabel}`,
    },
  ];
}

export const failedChecks = (checks: CertCheck[]) => checks.filter((c) => !c.ok);

/** Which changes a certificate in `state` at `level` accepts (D-1005, D-1010). */
export function allowedActions(state: CertState, level: number): CertAction[] {
  if (state !== "valid" && state !== "expired") return [];
  const out: CertAction[] = ["renewed"];
  if (level > 1) out.push("upgraded");
  if (level < 3) out.push("downgraded");
  out.push("revoked");
  return out;
}

/** The level an upgrade / downgrade must move to: one step (bylaws: step by step). */
export const targetLevel = (action: "upgraded" | "downgraded", level: number) =>
  action === "upgraded" ? level - 1 : level + 1;

/** Start of the renewed validity: the day after the old end, or the renewal day if it lapsed. */
export function renewalStart(oldEnd: Date, renewedOn: Date): Date {
  const next = new Date(oldEnd.getTime() + 86_400_000);
  return renewedOn > next ? renewedOn : next;
}
