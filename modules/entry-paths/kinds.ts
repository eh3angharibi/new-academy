/**
 * Fixed entry types and programme statuses of «نحوه‌ی ورود به مرکز» (D-714, D-715). Client-safe.
 *
 * `purposes` says what an entry of this kind leads to, so later modules can offer only the
 * fitting paths: assessment (کانون ارزیابی) and/or learning (توسعه و یادگیری).
 */
export const ENTRY_KINDS = [
  {
    value: "talent",
    label: "استعدادیابی",
    hint: "طرح‌های شناسایی استعداد (مثل چمران ۱ و ۲): سنجش در کانون و سپس مسیر توسعه",
    tone: "primary",
    purposes: { assessment: true, learning: true },
  },
  {
    value: "appointment",
    label: "انتصابات",
    hint: "کانون انتصابات مدیریتی: سنجش فرد پیش از انتصاب در یک سمت",
    tone: "warning",
    purposes: { assessment: true, learning: false },
  },
  {
    value: "development",
    label: "توسعه و یادگیری",
    hint: "دوره‌های توسعه‌ای: ورود برای آموزش، بدون کانون ارزیابی",
    tone: "info",
    purposes: { assessment: false, learning: true },
  },
] as const;

export type EntryKind = (typeof ENTRY_KINDS)[number]["value"];
export type EntryPurpose = keyof (typeof ENTRY_KINDS)[number]["purposes"];

export const ENTRY_KIND_VALUES = ENTRY_KINDS.map((k) => k.value) as [EntryKind, ...EntryKind[]];

export const entryKindOf = (v: string) => ENTRY_KINDS.find((k) => k.value === v) ?? ENTRY_KINDS[0];

/** Kinds whose entries lead to `purpose` (e.g. assessment-tool pick-lists use «assessment»). */
export const kindsFor = (purpose: EntryPurpose): EntryKind[] =>
  ENTRY_KINDS.filter((k) => k.purposes[purpose]).map((k) => k.value);

export const ENTRY_STATUSES = [
  { value: "planned", label: "برنامه‌ریزی‌شده", tone: "info" },
  { value: "running", label: "در حال اجرا", tone: "success" },
  { value: "closed", label: "بسته‌شده", tone: "neutral" },
] as const;

export type EntryStatus = (typeof ENTRY_STATUSES)[number]["value"];

export const ENTRY_STATUS_VALUES = ENTRY_STATUSES.map((s) => s.value) as [EntryStatus, ...EntryStatus[]];

export const entryStatusOf = (v: string) => ENTRY_STATUSES.find((s) => s.value === v) ?? ENTRY_STATUSES[1];
