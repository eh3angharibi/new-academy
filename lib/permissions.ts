/**
 * Permission catalog — the single source of truth. Adding a section = adding one entry.
 * Shared by server (access checks) and client (role matrix, menus).
 */

export type PermissionGroup = "admin" | "assessor" | "viewer";

export type PermissionDef = {
  key: string;
  label: string;
  group: PermissionGroup;
  /** Only the super admin may hold this permission; it cannot be granted to other roles. */
  superOnly?: boolean;
};

export const PERMISSIONS = [
  { key: "admin.dashboard", label: "داشبورد ادمین", group: "admin" },
  { key: "admin.users", label: "مدیریت کاربران", group: "admin", superOnly: true },
  { key: "admin.roles", label: "نقش‌ها و دسترسی", group: "admin", superOnly: true },
  { key: "admin.field_builder", label: "فیلدهای پویا", group: "admin", superOnly: true },
  { key: "admin.categories", label: "مدیریت دسته‌ها", group: "admin", superOnly: true },
  { key: "admin.holdings", label: "مدیریت هلدینگ‌ها", group: "admin", superOnly: true },
  { key: "admin.companies", label: "مدیریت شرکت‌ها", group: "admin", superOnly: true },
  { key: "admin.org_structure", label: "ساختار سازمانی (بخش و دپارتمان)", group: "admin", superOnly: true },
  { key: "admin.job_positions", label: "مشخصات شغل (سمت و سطح مدیریتی)", group: "admin", superOnly: true },
  { key: "admin.person_vocabulary", label: "واژگان فرد و استخدام", group: "admin", superOnly: true },
  { key: "admin.indicators", label: "شاخص‌ها و دوره‌ی زمانی", group: "admin", superOnly: true },
  { key: "admin.excel_model", label: "مدل داده و نمونه‌ی اکسل", group: "admin" },
  { key: "admin.hr_core", label: "هسته‌ی منابع انسانی (افراد، پست، انتصاب)", group: "admin" },
  { key: "admin.capability_network", label: "شبکه‌ی قابلیت‌ها", group: "admin" },
  { key: "admin.content", label: "محتوا و انتشارات (اشتراک محتوا)", group: "admin" },
  { key: "admin.competencies", label: "شایستگی‌ها", group: "admin" },
  { key: "admin.assessment_center", label: "کانون ارزیابی", group: "admin" },
  { key: "admin.assessment_finance", label: "امور مالی کانون ارزیابی (قرارداد و هزینه)", group: "admin" },
  { key: "admin.learning_development", label: "توسعه و یادگیری", group: "admin" },
  {
    key: "admin.organizing",
    label: "ساماندهی و پایش (مصوبات، گواهینامه، هسته‌ها، جانشین‌پروری، پایش)",
    group: "admin",
  },
  { key: "admin.talent_pool", label: "مخزن استعداد", group: "admin" },
  { key: "admin.manager_journey", label: "مسیر مدیر شدن", group: "admin" },
  { key: "admin.holding_panel", label: "پنل ادمین هلدینگ/شرکت (داشبورد محدوده)", group: "admin" },
  { key: "admin.center_inbox", label: "صندوق پیام رئیس مرکز (پاسخ به پیام افراد)", group: "admin" },
  { key: "admin.system_feedback", label: "نظرات کاربران درباره‌ی سامانه", group: "admin" },
  { key: "assessor.panel", label: "پنل ارزیاب", group: "assessor" },
  // The personal panel of a person (D-1702). viewer.panel opens it; each section has its own key.
  { key: "viewer.panel", label: "پنل شخصی: خانه و اطلاعات شغلی من", group: "viewer" },
  { key: "viewer.report_card", label: "کارنامه‌ی من (سنجش و ارزیابی)", group: "viewer" },
  { key: "viewer.learning", label: "آموزش و توسعه‌ی من (دوره‌ها و لایسنس)", group: "viewer" },
  { key: "viewer.organizing", label: "ساماندهی و پایش من (گواهینامه و هسته)", group: "viewer" },
  { key: "viewer.content", label: "محتوا و انتشارات (کتابخانه‌ی من)", group: "viewer" },
  { key: "viewer.contact", label: "ارتباط با رئیس مرکز", group: "viewer" },
  { key: "viewer.feedback", label: "ثبت نظر درباره‌ی سامانه", group: "viewer" },
] as const satisfies readonly PermissionDef[];

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSION_KEYS: PermissionKey[] = PERMISSIONS.map((p) => p.key);
const KEY_SET = new Set<string>(ALL_PERMISSION_KEYS);
const SUPER_ONLY = new Set<string>(
  PERMISSIONS.filter((p) => "superOnly" in p && p.superOnly).map((p) => p.key),
);

export const isPermissionKey = (k: string): k is PermissionKey => KEY_SET.has(k);
export const isSuperOnlyPermission = (k: string) => SUPER_ONLY.has(k);

export const PERMISSION_GROUP_LABELS: Record<PermissionGroup, string> = {
  admin: "پنل مدیریت",
  assessor: "پنل ارزیاب",
  viewer: "پنل شخصی (مشاهده‌گر)",
};

export const SUPER_ADMIN_SLUG = "super_admin";

export const SYSTEM_ROLES = [
  { slug: "super_admin", name: "ادمین کل", isSuper: true },
  { slug: "holding_admin", name: "ادمین هلدینگ", isSuper: false },
  { slug: "company_admin", name: "ادمین شرکت", isSuper: false },
  { slug: "assessor", name: "ارزیاب", isSuper: false },
  { slug: "viewer", name: "مشاهده‌گر", isSuper: false },
] as const;

export type Panel = "admin" | "assessor" | "viewer";

export const PANELS: { key: Panel; href: string; title: string }[] = [
  { key: "admin", href: "/admin", title: "پنل مدیریت" },
  { key: "assessor", href: "/assessor", title: "پنل ارزیاب" },
  { key: "viewer", href: "/viewer", title: "پنل شخصی" },
];

/** Panels a set of permissions opens. */
export function panelsFor(perms: ReadonlySet<string>): Panel[] {
  const out: Panel[] = [];
  if ([...perms].some((p) => p.startsWith("admin."))) out.push("admin");
  if (perms.has("assessor.panel")) out.push("assessor");
  if (perms.has("viewer.panel")) out.push("viewer");
  return out;
}

/** Removes unknown and super-only keys (for non-super roles). */
export function sanitizePermissionKeys(keys: readonly string[], isSuper: boolean): PermissionKey[] {
  const uniq = [...new Set(keys)].filter(isPermissionKey);
  return isSuper ? ALL_PERMISSION_KEYS : uniq.filter((k) => !isSuperOnlyPermission(k));
}

const EXPLICIT_ONLY = [
  "admin.excel_model",
  "admin.assessment_finance",
  "admin.center_inbox",
  "admin.system_feedback",
] as const;

/** Every section of the personal panel (the system viewer role's default, D-1702). */
export const VIEWER_PERMISSION_KEYS: PermissionKey[] = PERMISSIONS.filter((p) => p.group === "viewer").map(
  (p) => p.key,
);

/** Default permission sets for the system roles (seed). */
export function defaultPermissionsFor(slug: string): PermissionKey[] {
  switch (slug) {
    case "super_admin":
      return ALL_PERMISSION_KEYS;
    case "holding_admin":
    case "company_admin":
      return ALL_PERMISSION_KEYS.filter(
        // Centre finance, the centre-head inbox and the feedback report are granted explicitly in
        // the permission matrix, never by default (D-1407, D-1706).
        (k) =>
          k.startsWith("admin.") &&
          !isSuperOnlyPermission(k) &&
          !(EXPLICIT_ONLY as readonly string[]).includes(k),
      );
    case "assessor":
      return ["assessor.panel"];
    case "viewer":
      return VIEWER_PERMISSION_KEYS;
    default:
      return [];
  }
}
