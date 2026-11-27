/**
 * Competencies of «کانون انتصابات مدیریتی» (AM, 53) and «طرح استعدادیابی چمران ۱» (expert-Chamran1,
 * 21), as given by the user on 2026-11-25 (D-1501). One row per old category («دسته مادر») with its
 * four slots COM1..COM4. `family` is the job family the category maps to (for the competency models
 * that come next); `familySure: false` marks a mapping guessed from the competency titles.
 * The importer (scripts/import-competencies.ts) folds repeated titles into one catalogue competency.
 */
export type SourceGroup = {
  program: "AM" | "expert-Chamran1";
  code: string;
  label: string;
  family: string;
  familySure: boolean;
  comps: string[];
};

export const PROGRAMS = {
  AM: "کانون انتصابات مدیریتی",
  "expert-Chamran1": "طرح استعدادیابی چمران ۱",
} as const;

export const GROUPS: SourceGroup[] = [
  // ── کانون انتصابات مدیریتی (AM)
  { program: "AM", code: "CP", label: "تدارکات و خرید", family: "تأمین، تدارکات و دارایی‌های فیزیکی", familySure: false,
    comps: ["ارزیابی تأمین‌کنندگان", "مدیریت بودجه و هزینه", "مدیریت و کنترل فرآیند", "مدیریت ریسک"] },
  { program: "AM", code: "CS", label: "بازرگانی و فروش", family: "بازرگانی و فروش", familySure: true,
    comps: ["تحلیل بازار، رقبا و فرصت‌ها", "تحلیل سودآوری و قیمت‌گذاری", "تدوین و اصلاح استراتژی فروش و کانال‌های توزیع", "پیش‌بینی تقاضا و مدیریت موجودی"] },
  { program: "AM", code: "FA", label: "مالی و حسابداری", family: "مالی", familySure: true,
    comps: ["تحلیل مالی و حسابداری پیشرفته", "مدل‌سازی مالی و ارزیابی پروژه", "مدیریت ریسک مالی و پوشش", "برنامه‌ریزی مالی و ساختاردهی سرمایه"] },
  { program: "AM", code: "FI", label: "سرمایه‌گذاری", family: "تأمین سرمایه و سرمایه‌گذاری", familySure: false,
    comps: ["تفکر تحلیلی و توان تجزیه و تحلیل مالی", "بینش سرمایه‌گذاری و تصمیم‌گیری راهبردی", "درک ساختار مالی و هم‌افزایی میان شرکت‌ها", "مدیریت ریسک و اصول حاکمیت شرکتی"] },
  { program: "AM", code: "HR", label: "منابع انسانی", family: "توسعه منابع انسانی", familySure: true,
    comps: ["مدیریت روابط کارکنان و مذاکره", "مدیریت جبران خدمات", "مدیریت عملکرد و ارزیابی شایستگی", "مدیریت جذب، نگهداشت و توسعه سرمایه انسانی"] },
  { program: "AM", code: "HSE", label: "ایمنی، بهداشت و محیط زیست", family: "HSE (ایمنی، بهداشت و محیط زیست)", familySure: true,
    comps: ["طراحی و پیاده‌سازی برنامه‌های پیشگیرانه", "تحلیل هزینه‌فایده اقدامات ایمنی", "تجزیه و تحلیل داده‌های حوادث و نواقص ایمنی", "ارتباط و گزارش‌دهی ایمنی به ذی‌نفعان"] },
  { program: "AM", code: "LA", label: "حقوقی", family: "حقوقی", familySure: true,
    comps: ["مشاوره حقوقی استراتژیک به مدیریت ارشد", "تنظیم و بررسی قراردادهای کلان و چندجانبه", "مدیریت ریسک حقوقی", "تحلیل مسائل حقوقی پیچیده"] },
  { program: "AM", code: "MP", label: "تولید و نگهداری", family: "تولید، عملیات و بهره‌برداری", familySure: false,
    comps: ["تحلیل عملیاتی و بهره‌وری", "برنامه‌ریزی تولید و ظرفیت‌سنجی", "مدیریت نگهداری و تعمیرات", "تحلیل اقتصادی و بودجه‌بندی فنی"] },
  { program: "AM", code: "PP", label: "برنامه‌ریزی و کنترل پروژه", family: "پروژه", familySure: false,
    comps: ["مدیریت ریسک", "برنامه‌ریزی استراتژیک پروژه", "تحلیل عملکرد پروژه", "تصمیم‌گیری مبتنی بر داده"] },
  { program: "AM", code: "PR", label: "روابط عمومی", family: "روابط عمومی", familySure: true,
    comps: ["طراحی استراتژی ارتباطی", "مدیریت بحران و شهرت", "تولید محتوا و روایت‌پردازی", "اندازه‌گیری و تحلیل اثربخشی"] },
  // COM1 and COM2 are the same title in the source; it is imported once (D-1501).
  { program: "AM", code: "PRM", label: "املاک و اموال", family: "املاک و مستغلات", familySure: false,
    comps: ["برنامه‌ریزی و مدیریت نگهداری ساختمان‌ها و اموال", "برنامه‌ریزی و مدیریت نگهداری ساختمان‌ها و اموال", "حل اختلاف و مدیریت ریسک قراردادی", "ارتباط و گزارش‌دهی به ذی‌نفعان"] },
  { program: "AM", code: "RM", label: "ملکی", family: "املاک و مستغلات", familySure: false,
    comps: ["تحلیل و مدیریت قراردادهای ملکی"] },
  { program: "AM", code: "SI", label: "بازرسی", family: "کنترل و تضمین کیفیت", familySure: false,
    comps: ["تحلیل و بررسی قراردادها", "کشف تخلف و ریسک‌های سازمانی", "تحلیل و مقایسه داده‌های بازار و قیمت‌ها", "تهیه گزارش تحلیلی و ارائه پیشنهادهای عملی"] },
  { program: "AM", code: "SandM", label: "سیستم‌ها و روش‌ها", family: "فناوری اطلاعات", familySure: false,
    comps: ["تحلیل و ارزیابی راهکارها", "مدیریت قرارداد و الزامات حقوقی-فنی", "برنامه‌ریزی و مدیریت پیاده‌سازی", "مدیریت ریسک فنی و عملیاتی ERP"] },

  // ── طرح استعدادیابی چمران ۱ (expert-Chamran1) — families as in scripts/import-entry-paths.ts (D-718)
  { program: "expert-Chamran1", code: "CEO", label: "مدیریت عامل", family: "مدیریت عامل", familySure: true,
    comps: ["ورزیدگی شخصی و چابکی فردی", "تحلیل مالی و مدیریت ریسک", "شم کسب و کار و تحول‌گرایی", "رهبری الهام‌بخش و توسعه‌دهنده"] },
  { program: "expert-Chamran1", code: "Legal", label: "حقوقی", family: "حقوقی", familySure: true,
    comps: ["تسلط تخصصی و حقوقی", "تاب‌آوری", "رهبری تغییر", "نتیجه‌گرایی"] },
  { program: "expert-Chamran1", code: "PR", label: "روابط عمومی", family: "روابط عمومی", familySure: true,
    comps: ["تولید محتوا و روایت‌پردازی", "مدیریت بحران رسانه‌ای", "تحلیل داده‌ها و اطلاعات رسانه‌ای"] },
  { program: "expert-Chamran1", code: "bazargani", label: "بازرگانی و فروش", family: "بازرگانی و فروش", familySure: true,
    comps: ["ارزیابی تأمین‌کنندگان", "مدیریت ریسک", "مدیریت بودجه و هزینه"] },
  { program: "expert-Chamran1", code: "fin", label: "مالی", family: "مالی", familySure: true,
    comps: ["تحلیل مالی و حسابداری پیشرفته", "مدل‌سازی مالی و ارزیابی پروژه", "مدیریت ریسک مالی و پوشش", "برنامه‌ریزی مالی و ساختاردهی سرمایه"] },
  { program: "expert-Chamran1", code: "hrs", label: "منابع انسانی", family: "توسعه منابع انسانی", familySure: true,
    comps: ["مدیریت روابط کارکنان و مذاکره", "مدیریت جبران خدمات", "مدیریت توسعه HR"] },
];

/**
 * Behavioural / leadership titles go to «عمومی» (scored in the centre score like the rest); every
 * other title is technical knowledge of a family → «تخصصی» (D-1501).
 */
export const GENERAL = new Set([
  "ورزیدگی شخصی و چابکی فردی",
  "شم کسب و کار و تحول‌گرایی",
  "رهبری الهام‌بخش و توسعه‌دهنده",
  "تاب‌آوری",
  "رهبری تغییر",
  "نتیجه‌گرایی",
  "تصمیم‌گیری مبتنی بر داده",
]);
