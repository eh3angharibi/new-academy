/**
 * Client-safe constants and fixed code scales of the course catalogue (D-901). A DB CHECK accepts
 * only these keys.
 */
import { DOCUMENT_MIMES } from "@/lib/file-types";

export const COURSES_HREF = "/admin/learning/courses";
export const COURSES_API = "/api/admin/learning-courses";
export const COURSES_TITLE = "کاتالوگ دوره‌ها";

/** Syllabus attachment (PDF / Word / …). */
export const SYLLABUS_MIMES = DOCUMENT_MIMES;
export const courseSyllabusHref = (courseId: string) => `${COURSES_API}/${courseId}/syllabus`;

/** The four kinds of development tools of the bylaws (DOMAIN 6). */
export const LEARNING_TYPES = [
  {
    value: "formal",
    label: "رسمی",
    hint: "کلاس و کارگاه سرفصل‌محور؛ بیشتر برای دانش",
    tone: "primary",
  },
  {
    value: "experiential",
    label: "تجربی",
    hint: "یادگیری در کار: پروژه، مأموریت، چرخش شغلی",
    tone: "success",
  },
  {
    value: "interactive",
    label: "تعاملی",
    hint: "کوچینگ، منتورینگ، شبیه‌ساز؛ بیشتر برای مهارت",
    tone: "info",
  },
  {
    value: "feedback",
    label: "بازخوردی",
    hint: "بازخورد ۳۶۰ و جلسات بازخورد برای اطمینان از شایستگی‌های پایه",
    tone: "warning",
  },
] as const;

export type LearningType = (typeof LEARNING_TYPES)[number]["value"];
export const LEARNING_TYPE_VALUES = LEARNING_TYPES.map((t) => t.value) as [LearningType, ...LearningType[]];
export const learningTypeOf = (v: string) => LEARNING_TYPES.find((t) => t.value === v) ?? LEARNING_TYPES[0];

/** How a course is delivered; offline and blended ones get a SpotPlayer licence per participant. */
export const DELIVERY_MODES = [
  { value: "in_person", label: "حضوری", tone: "primary", spotPlayer: false },
  { value: "online", label: "آنلاین (زنده)", tone: "info", spotPlayer: false },
  { value: "offline", label: "آفلاین (اسپات‌پلیر)", tone: "warning", spotPlayer: true },
  { value: "blended", label: "ترکیبی", tone: "neutral", spotPlayer: true },
] as const;

export type DeliveryMode = (typeof DELIVERY_MODES)[number]["value"];
export const DELIVERY_MODE_VALUES = DELIVERY_MODES.map((d) => d.value) as [DeliveryMode, ...DeliveryMode[]];
export const deliveryModeOf = (v: string) => DELIVERY_MODES.find((d) => d.value === v) ?? DELIVERY_MODES[0];

/** Where a criterion's score comes from in a run (8b). */
export const CRITERION_SOURCES = [
  { value: "manual", label: "ورود دستی (لیکرت ۱ تا ۵)" },
  { value: "attendance", label: "خودکار از درصد حضور" },
] as const;

export type CriterionSource = (typeof CRITERION_SOURCES)[number]["value"];
export const CRITERION_SOURCE_VALUES = CRITERION_SOURCES.map((s) => s.value) as [
  CriterionSource,
  ...CriterionSource[],
];
export const criterionSourceOf = (v: string) =>
  CRITERION_SOURCES.find((s) => s.value === v) ?? CRITERION_SOURCES[0];

/** The four default criteria of SPEC 5.7, equally weighted. */
export const DEFAULT_CRITERIA: { label: string; weight: number; source: CriterionSource }[] = [
  { label: "مشارکت در یادگیری", weight: 25, source: "attendance" },
  { label: "تکالیف و پروژه‌ها", weight: 25, source: "manual" },
  { label: "ارزیابی منتور", weight: 25, source: "manual" },
  { label: "ارزیابی مدیر آموزش و توسعه", weight: 25, source: "manual" },
];

export const DEFAULT_PASS_THRESHOLD = 60;
/** Default «حداقل گپ برای پیشنهاد» of a new course (D-918); each course sets its own. */
export const DEFAULT_MIN_GAP = 20;

/** Share of each weight in the total, as whole percents (for display). */
export function weightShares(weights: readonly number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (total > 0 ? Math.round((w / total) * 100) : 0));
}
