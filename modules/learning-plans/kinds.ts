/**
 * Client-safe constants of learning paths, the annual plan and the macro view (D-908..D-912).
 * DB CHECKs accept only these values.
 */
import { dateToJalali } from "@/lib/date-fa";

export const LEARNING_HREF = "/admin/learning";
export const LEARNING_TITLE = "نمای کلان آموزش و توسعه";
export const PATHS_HREF = "/admin/learning/paths";
export const PATHS_API = "/api/admin/learning-paths";
export const PATHS_TITLE = "مسیرهای یادگیری";
export const PLANS_HREF = "/admin/learning/plans";
export const PLANS_API = "/api/admin/learning-plans";
export const PLAN_ITEMS_API = "/api/admin/learning-plan-items";
export const PLANS_TITLE = "برنامه‌ی سالانه‌ی آموزش";

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone?: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

export const PLAN_STATUSES = [
  { value: "draft", label: "پیش‌نویس", tone: "warning" },
  { value: "approved", label: "تأییدشده", tone: "success" },
  { value: "closed", label: "بسته‌شده", tone: "neutral" },
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number]["value"];
export const PLAN_STATUS_VALUES = valuesOf(PLAN_STATUSES);
export const planStatusOf = finder(PLAN_STATUSES);

export const PRIORITIES = [
  { value: "high", label: "بالا", tone: "danger" },
  { value: "normal", label: "عادی", tone: "neutral" },
  { value: "low", label: "پایین", tone: "info" },
] as const;
export type Priority = (typeof PRIORITIES)[number]["value"];
export const PRIORITY_VALUES = valuesOf(PRIORITIES);
export const priorityOf = finder(PRIORITIES);

export const ORIGINS = [
  { value: "path", label: "مسیر یادگیری" },
  { value: "gap", label: "گپ شایستگی کانون" },
  { value: "mandatory", label: "الزام سازمانی" },
  { value: "request", label: "درخواست هلدینگ/مدیر" },
  { value: "other", label: "سایر" },
] as const;
export type Origin = (typeof ORIGINS)[number]["value"];
export const ORIGIN_VALUES = valuesOf(ORIGINS);
export const originOf = finder(ORIGINS);

/** Jalali quarters; `0` stands for «طول سال» (no quarter) in forms and charts. */
export const QUARTERS = [
  { value: 1, label: "بهار", months: [1, 2, 3] },
  { value: 2, label: "تابستان", months: [4, 5, 6] },
  { value: 3, label: "پاییز", months: [7, 8, 9] },
  { value: 4, label: "زمستان", months: [10, 11, 12] },
] as const;
export const quarterLabel = (q: number | null) => QUARTERS.find((x) => x.value === q)?.label ?? "طول سال";
export const QUARTER_OPTIONS = [
  { value: "", label: "طول سال" },
  ...QUARTERS.map((q) => ({ value: String(q.value), label: q.label })),
];

/** Jalali year and quarter of a date. */
export function jalaliYearQuarter(d: Date): { year: number; quarter: number } {
  const j = dateToJalali(d);
  return { year: j.jy, quarter: Math.ceil(j.jm / 3) };
}

export const currentJalaliYear = (now = new Date()) => dateToJalali(now).jy;

/** Default targets of a new plan (bylaws: participation is a maturity indicator, DOMAIN 8). */
export const DEFAULT_TARGET_HOURS = 40;
export const DEFAULT_TARGET_PARTICIPATION = 80;
/** People per run when a draft row is generated from demand. */
export const DEFAULT_RUN_SIZE = 25;
