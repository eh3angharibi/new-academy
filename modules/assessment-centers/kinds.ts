/**
 * Fixed scales and paths of the assessment-centre module (D-806..D-809). Client-safe; DB CHECKs
 * accept only these values.
 */
export const AC_HREF = "/admin/assessment-center";
export const AC_TITLE = "کانون ارزیابی";
export const CENTERS_API = "/api/admin/assessment-centers";
export const ASSESSORS_HREF = `${AC_HREF}/assessors`;
export const ASSESSORS_API = "/api/admin/assessors";
export const TOOLS_HREF = `${AC_HREF}/tools`;
export const TOOLS_API = "/api/admin/assessment-tools";
export const CRITERIA_HREF = `${AC_HREF}/review-criteria`;
export const CRITERIA_API = "/api/admin/center-review-criteria";
export const CANDIDATES_API = "/api/admin/assessment-candidates";
/** Download URL of a candidate's detailed report (D-818). */
export const detailedReportHref = (candidateId: string) => `${CANDIDATES_API}/${candidateId}/detailed-report`;
export const REVIEWS_API = "/api/admin/center-reviews";

type Option = {
  value: string;
  label: string;
  tone?: "primary" | "success" | "warning" | "danger" | "info" | "neutral";
};
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

export const CENTER_STATUSES = [
  { value: "planned", label: "برنامه‌ریزی‌شده", tone: "info" },
  { value: "running", label: "در حال اجرا", tone: "primary" },
  { value: "integration", label: "جلسه‌ی یکپارچه‌سازی", tone: "warning" },
  { value: "closed", label: "بسته‌شده", tone: "success" },
  { value: "cancelled", label: "لغوشده", tone: "danger" },
] as const;
export type CenterStatus = (typeof CENTER_STATUSES)[number]["value"];
export const CENTER_STATUS_VALUES = valuesOf(CENTER_STATUSES);
export const centerStatusOf = finder(CENTER_STATUSES);

export const TEAM_ROLES = [
  { value: "lead", label: "سرارزیاب" },
  { value: "assessor", label: "ارزیاب" },
  { value: "psychologist", label: "روانشناس" },
  { value: "observer", label: "ناظر" },
  { value: "role_player", label: "ایفاگر نقش" },
  { value: "coordinator", label: "هماهنگ‌کننده" },
] as const;
export type TeamRole = (typeof TEAM_ROLES)[number]["value"];
export const TEAM_ROLE_VALUES = valuesOf(TEAM_ROLES);
export const teamRoleOf = finder(TEAM_ROLES);
/** Roles that rate candidates (others run or observe the centre). */
export const RATING_ROLES: readonly TeamRole[] = ["lead", "assessor", "psychologist"];

export const CANDIDATE_STATUSES = [
  { value: "nominated", label: "معرفی‌شده", tone: "neutral" },
  { value: "invited", label: "دعوت‌شده", tone: "info" },
  { value: "present", label: "حاضر", tone: "primary" },
  { value: "absent", label: "غایب", tone: "danger" },
  { value: "withdrawn", label: "انصراف", tone: "danger" },
  { value: "assessed", label: "ارزیابی‌شده", tone: "warning" },
  { value: "finalized", label: "نهایی‌شده", tone: "success" },
] as const;
export type CandidateStatus = (typeof CANDIDATE_STATUSES)[number]["value"];
export const CANDIDATE_STATUS_VALUES = valuesOf(CANDIDATE_STATUSES);
export const candidateStatusOf = finder(CANDIDATE_STATUSES);
/** Until assessed, the competency model snapshot follows the target (D-808). */
export const SNAPSHOT_OPEN: readonly CandidateStatus[] = ["nominated", "invited", "present", "absent"];

export const TOOL_METHODS = [
  { value: "interview_structured", label: "مصاحبه‌ی ساختاریافته" },
  { value: "interview_semi", label: "مصاحبه‌ی نیمه‌ساختاریافته" },
  { value: "interview_open", label: "مصاحبه‌ی بدون ساختار" },
  { value: "questionnaire", label: "پرسشنامه" },
  { value: "test", label: "آزمون" },
  { value: "case_study", label: "موردکاوی" },
  { value: "in_basket", label: "کارتابل" },
  { value: "presentation", label: "ارائه‌ی شفاهی" },
  { value: "fact_finding", label: "جستجوی اطلاعات" },
  { value: "group_discussion", label: "بحث گروهی" },
  { value: "role_play", label: "ایفای نقش" },
  { value: "other", label: "سایر" },
] as const;
export type ToolMethod = (typeof TOOL_METHODS)[number]["value"];
export const TOOL_METHOD_VALUES = valuesOf(TOOL_METHODS);
export const toolMethodOf = finder(TOOL_METHODS);

export const TOOL_FORMATS = [
  { value: "individual", label: "انفرادی" },
  { value: "interactive", label: "تعاملی" },
  { value: "group", label: "گروهی" },
] as const;
export type ToolFormat = (typeof TOOL_FORMATS)[number]["value"];
export const TOOL_FORMAT_VALUES = valuesOf(TOOL_FORMATS);
export const toolFormatOf = finder(TOOL_FORMATS);

export const TOOL_DIFFICULTIES = [
  { value: "simple", label: "ساده" },
  { value: "challenging", label: "چالشی" },
] as const;
export type ToolDifficulty = (typeof TOOL_DIFFICULTIES)[number]["value"];
export const TOOL_DIFFICULTY_VALUES = valuesOf(TOOL_DIFFICULTIES);
export const toolDifficultyOf = finder(TOOL_DIFFICULTIES);

export const RESPONDENTS = [
  { value: "observer", label: "ناظر / ممیز" },
  { value: "assessor", label: "ارزیاب" },
  { value: "candidate", label: "شرکت‌کننده" },
] as const;
export type Respondent = (typeof RESPONDENTS)[number]["value"];
export const RESPONDENT_VALUES = valuesOf(RESPONDENTS);
export const respondentOf = finder(RESPONDENTS);

/** A centre is «رضایت‌بخش» at ≥ 60% of the maximum (the spec: 36 of 60). */
export const SATISFACTORY_PERCENT = 60;

/** Select options of a scale. */
export const optionsOf = (list: readonly Option[]) => list.map((o) => ({ value: o.value, label: o.label }));

/** Centre statuses in which assessors may enter raw ratings (D-810). */
export const RATING_OPEN: readonly CenterStatus[] = ["running", "integration"];

/** Recommendation of the integration session (D-811). */
export const RECOMMENDATIONS = [
  { value: "appoint", label: "تأیید برای انتصاب", tone: "success" },
  { value: "conditional", label: "انتصاب مشروط", tone: "info" },
  { value: "develop", label: "نیازمند توسعه", tone: "warning" },
  { value: "reject", label: "عدم تأیید", tone: "danger" },
] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number]["value"];
export const RECOMMENDATION_VALUES = valuesOf(RECOMMENDATIONS);
export const recommendationOf = finder(RECOMMENDATIONS);
