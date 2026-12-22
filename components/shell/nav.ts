import {
  AssessmentIcon,
  CalendarIcon,
  CapabilityIcon,
  CategoryIcon,
  CertificateIcon,
  CompanyIcon,
  CompetencyIcon,
  CourseIcon,
  DashboardIcon,
  DecisionIcon,
  DictionaryIcon,
  EntryPathIcon,
  FieldsIcon,
  FileIcon,
  FinanceIcon,
  HistoryIcon,
  IndicatorIcon,
  JobIcon,
  LearningIcon,
  LinkIcon,
  MessageIcon,
  SettingsIcon,
  ShareIcon,
  ShieldIcon,
  SmsIcon,
  StarIcon,
  TagsIcon,
  TalentIcon,
  UserIcon,
  UsersIcon,
  type IconType,
} from "@/components/ui/icons";
import type { Panel, PermissionKey } from "@/lib/permissions";
import { TAG_ACCESS } from "@/modules/behavior-tags/access";

export type NavItem = {
  href: string;
  label: string;
  icon: IconType;
  permission?: PermissionKey;
  anyOf?: PermissionKey[];
  superOnly?: boolean;
  /** Sub-pages shown indented under this item (one level, D-1601). */
  children?: NavItem[];
};

/** A label-only sub-heading inside a group, with its pages under it (no page of its own, D-1602). */
export type NavFolder = { label: string; icon: IconType; children: NavItem[] };
export type NavEntry = NavItem | NavFolder;
export const isNavFolder = (e: NavEntry): e is NavFolder => !("href" in e);

/** A menu group. A section without `title` renders its items without a heading (e.g. the dashboard). */
export type NavSection = { key: string; title?: string; icon?: IconType; items: NavEntry[] };

/**
 * Menus per panel, grouped into the main categories (D-109). Items are added to their group as
 * each phase ships; the server filters them by the user's permissions. A group whose items are
 * all filtered out is hidden; a group with no items yet shows «به‌زودی».
 */
export const NAV: Record<Panel, NavSection[]> = {
  admin: [
    {
      key: "home",
      items: [{ href: "/admin", label: "داشبورد", icon: DashboardIcon, permission: "admin.dashboard" }],
    },
    {
      key: "system",
      title: "مدیریت سامانه",
      icon: SettingsIcon,
      items: [
        {
          href: "/admin/users",
          label: "مدیریت کاربران",
          icon: UsersIcon,
          permission: "admin.users",
          children: [
            { href: "/admin/roles", label: "نقش‌ها و دسترسی", icon: ShieldIcon, permission: "admin.roles" },
          ],
        },
        { href: "/admin/audit-log", label: "گزارش تغییرات", icon: HistoryIcon, superOnly: true },
        { href: "/admin/sms-settings", label: "تنظیمات پیامک", icon: SmsIcon, superOnly: true },
        {
          href: "/admin/center-inbox",
          label: "صندوق پیام رئیس مرکز",
          icon: MessageIcon,
          permission: "admin.center_inbox",
        },
        {
          href: "/admin/system-feedback",
          label: "نظرات کاربران",
          icon: StarIcon,
          permission: "admin.system_feedback",
        },
        {
          href: "/admin/person-vocabulary",
          label: "واژگان فرد و استخدام",
          icon: DictionaryIcon,
          permission: "admin.person_vocabulary",
        },
        { href: "/admin/tags", label: "تگ‌ها و برچسب‌ها", icon: TagsIcon, anyOf: TAG_ACCESS.anyOf },
        {
          href: "/admin/categories",
          label: "دسته‌بندی‌ها",
          icon: CategoryIcon,
          permission: "admin.categories",
        },
        {
          href: "/admin/field-builder",
          label: "فیلدهای پویا",
          icon: FieldsIcon,
          permission: "admin.field_builder",
        },
      ],
    },
    {
      key: "core",
      title: "هسته اصلی سامانه",
      icon: CompanyIcon,
      items: [
        { href: "/admin/hr/people", label: "پروفایل افراد", icon: UserIcon, permission: "admin.hr_core" },
        { href: "/admin/positions", label: "مشخصات شغل", icon: JobIcon, permission: "admin.job_positions" },
        {
          href: "/admin/hr/assignments",
          label: "اتصال فرد و شغل",
          icon: LinkIcon,
          permission: "admin.hr_core",
        },
        {
          href: "/admin/hr/entry-paths",
          label: "نحوه‌های ورود به مرکز",
          icon: EntryPathIcon,
          permission: "admin.hr_core",
        },
      ],
    },
    {
      key: "assessment",
      title: "سنجش و ارزیابی",
      icon: AssessmentIcon,
      items: [
        {
          label: "هسته شایستگی",
          icon: CompetencyIcon,
          children: [
            {
              href: "/admin/competencies",
              label: "شایستگی‌ها",
              icon: CompetencyIcon,
              permission: "admin.competencies",
            },
            {
              href: "/admin/competencies/models",
              label: "مدل‌های شایستگی",
              icon: JobIcon,
              permission: "admin.competencies",
            },
          ],
        },
        {
          href: "/admin/assessment-center",
          label: "کانون ارزیابی",
          icon: AssessmentIcon,
          permission: "admin.assessment_center",
          children: [
            {
              href: "/admin/assessment-center/assessors",
              label: "بانک ارزیابان",
              icon: UsersIcon,
              permission: "admin.assessment_center",
            },
            {
              href: "/admin/assessment-center/tools",
              label: "بانک ابزار و تمرین",
              icon: CourseIcon,
              permission: "admin.assessment_center",
            },
            {
              href: "/admin/assessment-center/contracts",
              label: "امور مالی سنجش",
              icon: FinanceIcon,
              permission: "admin.assessment_finance",
            },
          ],
        },
        {
          href: "/admin/assessment-results",
          label: "نتایج و کارنامه‌ها",
          icon: FileIcon,
          permission: "admin.assessment_center",
        },
      ],
    },
    {
      key: "learning",
      title: "آموزش و توسعه",
      icon: LearningIcon,
      items: [
        {
          href: "/admin/learning",
          label: "نمای کلان توسعه",
          icon: DashboardIcon,
          permission: "admin.learning_development",
        },
        {
          href: "/admin/learning/plans",
          label: "برنامه‌ی سالانه",
          icon: IndicatorIcon,
          permission: "admin.learning_development",
        },
        {
          href: "/admin/learning/paths",
          label: "مسیرهای یادگیری",
          icon: LearningIcon,
          permission: "admin.learning_development",
        },
        {
          href: "/admin/learning/courses",
          label: "کاتالوگ دوره‌ها",
          icon: CourseIcon,
          permission: "admin.learning_development",
          children: [
            {
              href: "/admin/learning/runs",
              label: "اجرای دوره‌ها",
              icon: CalendarIcon,
              permission: "admin.learning_development",
            },
          ],
        },
      ],
    },
    {
      key: "monitoring",
      title: "ساماندهی و پایش",
      icon: IndicatorIcon,
      items: [
        {
          href: "/admin/organizing/certificates",
          label: "گواهینامه‌ها",
          icon: CertificateIcon,
          permission: "admin.organizing",
        },
        {
          href: "/admin/organizing/cores",
          label: "هسته‌های تخصصی",
          icon: UsersIcon,
          permission: "admin.organizing",
        },
        {
          href: "/admin/organizing/succession",
          label: "جانشین‌پروری",
          icon: TalentIcon,
          permission: "admin.organizing",
        },
        {
          href: "/admin/organizing/decisions",
          label: "مصوبات ارکان",
          icon: DecisionIcon,
          permission: "admin.organizing",
        },
        {
          href: "/admin/content-sharing",
          label: "محتوا و انتشارات",
          icon: ShareIcon,
          permission: "admin.content",
        },
      ],
    },
    {
      key: "capability",
      title: "شبکه قابلیت‌ها",
      icon: CapabilityIcon,
      items: [
        {
          href: "/admin/talent-pool",
          label: "مخزن استعداد",
          icon: TalentIcon,
          permission: "admin.talent_pool",
        },
      ],
    },
  ],
  assessor: [
    {
      key: "home",
      items: [{ href: "/assessor", label: "داشبورد", icon: DashboardIcon, permission: "assessor.panel" }],
    },
  ],
  // The personal panel (D-1702): one item per section, each behind its own viewer.* permission.
  viewer: [
    {
      key: "home",
      items: [{ href: "/viewer", label: "خانه", icon: DashboardIcon, permission: "viewer.panel" }],
    },
    {
      key: "mine",
      title: "پرونده‌ی من",
      icon: UserIcon,
      items: [
        { href: "/viewer/job", label: "اطلاعات شغلی من", icon: JobIcon, permission: "viewer.panel" },
        {
          href: "/viewer/report-card",
          label: "کارنامه‌ی من",
          icon: FileIcon,
          permission: "viewer.report_card",
        },
        {
          href: "/viewer/learning",
          label: "آموزش و توسعه‌ی من",
          icon: LearningIcon,
          permission: "viewer.learning",
        },
        {
          href: "/viewer/organizing",
          label: "ساماندهی و پایش من",
          icon: CertificateIcon,
          permission: "viewer.organizing",
        },
      ],
    },
    {
      key: "library",
      items: [
        {
          href: "/viewer/content",
          label: "محتوا و انتشارات",
          icon: ShareIcon,
          permission: "viewer.content",
        },
      ],
    },
    {
      key: "contact",
      title: "ارتباط",
      icon: MessageIcon,
      items: [
        {
          href: "/viewer/messages",
          label: "ارتباط با رئیس مرکز",
          icon: MessageIcon,
          permission: "viewer.contact",
        },
        {
          href: "/viewer/feedback",
          label: "نظر درباره‌ی سامانه",
          icon: StarIcon,
          permission: "viewer.feedback",
        },
      ],
    },
  ],
};

/** Every menu item of a panel, flattened. */
export const navItems = (panel: Panel): NavItem[] =>
  NAV[panel].flatMap((s) =>
    s.items.flatMap((e) => (isNavFolder(e) ? e.children : [e, ...(e.children ?? [])])),
  );
