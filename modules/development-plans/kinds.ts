/**
 * Client-safe constants and fixed code scales of the individual development plan (IDP, step 8c,
 * D-913..D-917). DB CHECKs accept only these values.
 */
export const PLAN_ITEMS_API = "/api/admin/development-plan-items";

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone?: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

export const PLAN_STATUSES = [
  { value: "proposed", label: "پیشنهادی", tone: "info" },
  { value: "approved", label: "تأییدشده", tone: "primary" },
  { value: "in_progress", label: "در حال اجرا", tone: "warning" },
  { value: "done", label: "انجام‌شده", tone: "success" },
  { value: "rejected", label: "ردشده", tone: "danger" },
  { value: "cancelled", label: "لغوشده", tone: "neutral" },
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number]["value"];
export const PLAN_STATUS_VALUES = valuesOf(PLAN_STATUSES);
export const planStatusOf = finder(PLAN_STATUSES);
/** Items that still stand in the plan (block a duplicate recommendation of the same course). */
export const OPEN_PLAN_STATUSES: readonly PlanStatus[] = ["proposed", "approved", "in_progress"];

/** «نوع اقدام» of the design (learning.md §6-1). */
export const PLAN_ACTION_TYPES = [
  { value: "course", label: "دوره" },
  { value: "coaching", label: "کوچینگ" },
  { value: "mentoring", label: "منتورینگ" },
  { value: "project", label: "پروژه / مأموریت" },
  { value: "reading", label: "مطالعه" },
  { value: "other", label: "سایر" },
] as const;
export type PlanActionType = (typeof PLAN_ACTION_TYPES)[number]["value"];
export const PLAN_ACTION_VALUES = valuesOf(PLAN_ACTION_TYPES);
export const planActionOf = finder(PLAN_ACTION_TYPES);
/** Targets of «تبدیل به اقدام دیگر». */
export const OTHER_ACTION_TYPES = PLAN_ACTION_TYPES.filter((a) => a.value !== "course");

/** Status actions an expert takes on an item (`/…/<id>/status`). */
export const PLAN_ACTIONS = ["approve", "reject", "cancel", "convert", "complete"] as const;
export type PlanAction = (typeof PLAN_ACTIONS)[number];
