/**
 * Fixed kinds of report-card events (D-812). Client-safe; a DB CHECK accepts only these keys.
 * Later modules (learning, certificates, monitoring) add their kinds here and to the CHECK.
 */
export const EVENT_KINDS = [
  { value: "assignment_started", label: "انتصاب", tone: "primary", group: "career" },
  { value: "assignment_ended", label: "پایان تصدی", tone: "neutral", group: "career" },
  { value: "center_nominated", label: "معرفی به کانون", tone: "info", group: "assessment" },
  { value: "center_status", label: "کانون ارزیابی", tone: "info", group: "assessment" },
  { value: "result_finalized", label: "نتیجه‌ی کانون", tone: "success", group: "assessment" },
  { value: "result_reopened", label: "بازگشایی نتیجه", tone: "warning", group: "assessment" },
  { value: "detailed_report_attached", label: "کارنامه‌ی تفصیلی", tone: "info", group: "assessment" },
  { value: "learning_recommended", label: "پیشنهاد دوره", tone: "primary", group: "learning" },
  { value: "development_plan_status", label: "برنامه‌ی توسعه", tone: "neutral", group: "learning" },
  { value: "learning_enrolled", label: "ثبت‌نام دوره", tone: "info", group: "learning" },
  { value: "learning_completed", label: "پایان دوره", tone: "success", group: "learning" },
  { value: "certificate_issued", label: "صدور گواهینامه", tone: "success", group: "certificate" },
  { value: "certificate_renewed", label: "تمدید گواهینامه", tone: "success", group: "certificate" },
  { value: "certificate_upgraded", label: "ارتقای گواهینامه", tone: "primary", group: "certificate" },
  { value: "certificate_downgraded", label: "تنزل گواهینامه", tone: "warning", group: "certificate" },
  { value: "certificate_revoked", label: "ابطال گواهینامه", tone: "danger", group: "certificate" },
] as const;

export type EventKind = (typeof EVENT_KINDS)[number]["value"];
export const eventKindOf = (v: string) => EVENT_KINDS.find((k) => k.value === v) ?? EVENT_KINDS[0];

export type PersonEventDto = {
  id: string;
  kind: EventKind;
  kindLabel: string;
  tone: (typeof EVENT_KINDS)[number]["tone"];
  /** «YYYY-MM-DD». */
  occurredAt: string;
  title: string;
  detail: string | null;
  confidential: boolean;
  actor: string | null;
  refType: string | null;
  refId: string | null;
};
