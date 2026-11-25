/**
 * Paths and fixed scales of succession (D-1016, D-1017). Client-safe; DB CHECKs accept only these.
 */
export const SUCCESSION_HREF = "/admin/organizing/succession";
export const SUCCESSION_TITLE = "جانشین‌پروری و نیازهای مدیریتی";
export const NEEDS_API = "/api/admin/succession-needs";
export const CANDIDATES_API = "/api/admin/succession-candidates";
export const REPORT_HREF = `${SUCCESSION_HREF}/report`;
export const REPORT_TITLE = "وضعیت انتصاب دارندگان گواهینامه";

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

export const NEED_REASONS = [
  { value: "vacancy", label: "سمت خالی", tone: "danger" },
  { value: "retirement", label: "بازنشستگی متصدی", tone: "warning" },
  { value: "new_post", label: "سمت جدید", tone: "info" },
  { value: "rotation", label: "جابه‌جایی متصدی", tone: "info" },
  { value: "planned", label: "برنامه‌ی جانشینی", tone: "primary" },
  { value: "other", label: "سایر", tone: "neutral" },
] as const;
export type NeedReason = (typeof NEED_REASONS)[number]["value"];
export const NEED_REASON_VALUES = valuesOf(NEED_REASONS);
export const needReasonOf = finder(NEED_REASONS);

export const NEED_STATUSES = [
  { value: "open", label: "باز", tone: "warning" },
  { value: "reviewing", label: "در حال بررسی", tone: "info" },
  { value: "decided", label: "تصمیم‌گرفته", tone: "success" },
  { value: "closed", label: "بسته", tone: "neutral" },
  { value: "cancelled", label: "لغوشده", tone: "danger" },
] as const;
export type NeedStatus = (typeof NEED_STATUSES)[number]["value"];
export const NEED_STATUS_VALUES = valuesOf(NEED_STATUSES);
export const needStatusOf = finder(NEED_STATUSES);
export const OPEN_NEED_STATUSES: readonly NeedStatus[] = ["open", "reviewing"];

export const CANDIDATE_STATUSES = [
  { value: "eligible", label: "واجد شرایط برای بررسی", tone: "neutral" },
  { value: "introduced", label: "معرفی‌شده", tone: "info" },
  { value: "reviewing", label: "در حال بررسی", tone: "primary" },
  { value: "selected", label: "انتخاب‌شده", tone: "success" },
  { value: "rejected", label: "ردشده", tone: "danger" },
  { value: "withdrawn", label: "انصراف", tone: "neutral" },
] as const;
export type SuccessionCandidateStatus = (typeof CANDIDATE_STATUSES)[number]["value"];
export const CANDIDATE_STATUS_VALUES = valuesOf(CANDIDATE_STATUSES);
export const candidateStatusOf = finder(CANDIDATE_STATUSES);

export const CERT_FIT_LABELS = { same: "هم‌سطح", below: "نیازمند توسعه (یک سطح پایین‌تر)" } as const;

/** Where a certificate holder sits today (council report, D-1019). */
export const PLACEMENTS = [
  { value: "target", label: "در سمت هدفِ هم‌گروه", tone: "success" },
  { value: "family", label: "در سمت مدیریتی هم‌گروه (غیرهدف)", tone: "info" },
  { value: "other", label: "در سمتی از گروه دیگر", tone: "warning" },
  { value: "none", label: "بدون سمت جاری", tone: "danger" },
] as const;
export type Placement = (typeof PLACEMENTS)[number]["value"];
export const placementOf = finder(PLACEMENTS);
