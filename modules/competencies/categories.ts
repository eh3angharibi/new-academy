/**
 * Fixed competency categories and scoring modes (D-802). Client-safe. A DB CHECK accepts only
 * these keys, so reports cannot drift with free-text categories.
 *
 * `scoreGroup` says which result a scored competency feeds: the assessment-centre score
 * («نمره‌ی کانون») or the psychology score («نمره‌ی کانون روانشناسی»).
 */
export const COMPETENCY_CATEGORIES = [
  {
    value: "general",
    label: "عمومی",
    hint: "شایستگی‌های رفتاری مشترک همه‌ی مدیران (تحلیل مسئله، تصمیم‌گیرندگی، کار تیمی، …)",
    tone: "primary",
    scoreGroup: "center",
    defaultScoring: "scored",
  },
  {
    value: "specialized",
    label: "تخصصی",
    hint: "دانش و مهارت فنی-تخصصی گروه شغلی",
    tone: "info",
    scoreGroup: "center",
    defaultScoring: "scored",
  },
  {
    value: "organizational",
    label: "سازمانی",
    hint: "شایستگی‌های سازمانی بنیاد (ارزش‌ها، معرفتی-جهادی، …)",
    tone: "success",
    scoreGroup: "center",
    defaultScoring: "scored",
  },
  {
    value: "psychological",
    label: "روانشناختی",
    hint: "سلامت روان (دروازه‌ی قبول/رد)، ابعاد شناختی و روانی-شخصیتی",
    tone: "warning",
    scoreGroup: "psychology",
    defaultScoring: "scored",
  },
  {
    value: "org_context",
    label: "بافتار سازمانی",
    hint: "تناسب فرد با شرایط، فرهنگ و اقتضائات سازمان مقصد",
    tone: "neutral",
    scoreGroup: "center",
    defaultScoring: "descriptive",
  },
] as const;

export type CompetencyCategory = (typeof COMPETENCY_CATEGORIES)[number]["value"];
export const COMPETENCY_CATEGORY_VALUES = COMPETENCY_CATEGORIES.map((c) => c.value) as [
  CompetencyCategory,
  ...CompetencyCategory[],
];
export const competencyCategoryOf = (v: string) =>
  COMPETENCY_CATEGORIES.find((c) => c.value === v) ?? COMPETENCY_CATEGORIES[0];

/** How a competency counts in results (DOMAIN 9-4: mental health is a gate, personality is descriptive). */
export const SCORING_MODES = [
  {
    value: "scored",
    label: "نمره‌دار",
    hint: "نمره‌ی ۰ تا ۱۰۰ که در میانگین نمره‌ی کانون حساب می‌شود",
    tone: "success",
  },
  {
    value: "gate",
    label: "دروازه (قبول/رد)",
    hint: "رد شدن، فارغ از سایر نمره‌ها، توصیه را «عدم تأیید» می‌کند (مثل سلامت روان)",
    tone: "danger",
  },
  {
    value: "descriptive",
    label: "توصیفی",
    hint: "فقط توصیف و نمایش؛ در هیچ میانگینی حساب نمی‌شود (مثل شخصیت)",
    tone: "neutral",
  },
] as const;

export type ScoringMode = (typeof SCORING_MODES)[number]["value"];
export const SCORING_MODE_VALUES = SCORING_MODES.map((s) => s.value) as [ScoringMode, ...ScoringMode[]];
export const scoringModeOf = (v: string) => SCORING_MODES.find((s) => s.value === v) ?? SCORING_MODES[0];
