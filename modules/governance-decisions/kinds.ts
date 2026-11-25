/**
 * Paths and the fixed «مرجع» scale of governance decisions (D-1009). Client-safe; a DB CHECK accepts
 * only these values.
 */
export const ORGANIZING_TITLE = "ساماندهی و پایش";
export const DECISIONS_HREF = "/admin/organizing/decisions";
export const DECISIONS_API = "/api/admin/governance-decisions";
export const DECISIONS_TITLE = "مصوبات ارکان";

export const DECISION_BODIES = [
  { value: "council", label: "شورای سیاست‌گذاری", tone: "primary" },
  { value: "committee", label: "کمیته‌ی عالی فنی‌ـ‌تخصصی", tone: "info" },
  { value: "center_head", label: "رئیس مرکز", tone: "neutral" },
] as const;
export type DecisionBody = (typeof DECISION_BODIES)[number]["value"];
export const DECISION_BODY_VALUES = DECISION_BODIES.map((b) => b.value) as unknown as [
  DecisionBody,
  ...DecisionBody[],
];
export const decisionBodyOf = (v: string) => DECISION_BODIES.find((b) => b.value === v) ?? DECISION_BODIES[0];

/** «کمیته‌ی عالی فنی‌ـ‌تخصصی — مالی», «شورای سیاست‌گذاری», … */
export const authorityOf = (body: string, family: { name: string } | null) =>
  body === "committee" && family
    ? `${decisionBodyOf(body).label} — ${family.name}`
    : decisionBodyOf(body).label;
