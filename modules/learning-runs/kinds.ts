/**
 * Client-safe constants and fixed code scales of course runs (D-904..D-906). DB CHECKs accept
 * only these values.
 */
export const RUNS_HREF = "/admin/learning/runs";
export const RUNS_API = "/api/admin/learning-runs";
export const ENROLLMENTS_API = "/api/admin/learning-enrollments";
export const RUNS_TITLE = "اجرای دوره‌ها";

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone?: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;
export const optionsOf = (list: readonly Option[]) => list.map((o) => ({ value: o.value, label: o.label }));

export const RUN_STATUSES = [
  { value: "planned", label: "برنامه‌ریزی", tone: "info" },
  { value: "enrolling", label: "ثبت‌نام", tone: "primary" },
  { value: "running", label: "در حال اجرا", tone: "warning" },
  { value: "finished", label: "پایان‌یافته", tone: "success" },
  { value: "cancelled", label: "لغوشده", tone: "danger" },
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number]["value"];
export const RUN_STATUS_VALUES = valuesOf(RUN_STATUSES);
export const runStatusOf = finder(RUN_STATUSES);
/** Statuses an admin picks in the run form; «پایان‌یافته» comes only from «ثبت نتایج». */
export const EDITABLE_RUN_STATUSES = RUN_STATUSES.filter((s) => s.value !== "finished");
/** Runs that still take new participants. */
export const OPEN_RUN_STATUSES: readonly RunStatus[] = ["planned", "enrolling", "running"];

export const ENROLLMENT_STATUSES = [
  { value: "registered", label: "ثبت‌نام‌شده", tone: "neutral" },
  { value: "in_progress", label: "در حال گذراندن", tone: "primary" },
  { value: "passed", label: "قبول", tone: "success" },
  { value: "failed", label: "مردود", tone: "danger" },
  { value: "withdrawn", label: "انصراف", tone: "warning" },
  { value: "absent", label: "غیبت کامل", tone: "danger" },
] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number]["value"];
export const ENROLLMENT_STATUS_VALUES = valuesOf(ENROLLMENT_STATUSES);
export const enrollmentStatusOf = finder(ENROLLMENT_STATUSES);
/** Set by hand; passed / failed only by finishing the run. */
export const MANUAL_ENROLLMENT_STATUSES = ENROLLMENT_STATUSES.filter(
  (s) => s.value !== "passed" && s.value !== "failed",
);
/** People who leave a run without a result. */
export const DROPPED: readonly EnrollmentStatus[] = ["withdrawn", "absent"];

export const ENROLLMENT_SOURCES = [
  { value: "direct", label: "ثبت مستقیم مرکز" },
  { value: "manager", label: "معرفی مدیر / هلدینگ" },
  { value: "gap", label: "پیشنهاد بر اساس گپ شایستگی" },
] as const;
export type EnrollmentSource = (typeof ENROLLMENT_SOURCES)[number]["value"];
export const ENROLLMENT_SOURCE_VALUES = valuesOf(ENROLLMENT_SOURCES);
export const enrollmentSourceOf = finder(ENROLLMENT_SOURCES);

export const ATTENDANCE_STATUSES = [
  { value: "present", label: "حاضر", short: "ح", tone: "success" },
  { value: "late", label: "تأخیر", short: "ت", tone: "warning" },
  { value: "absent", label: "غایب", short: "غ", tone: "danger" },
  { value: "excused", label: "غیبت موجه", short: "م", tone: "neutral" },
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]["value"];
export const ATTENDANCE_STATUS_VALUES = valuesOf(ATTENDANCE_STATUSES);
export const attendanceStatusOf = finder(ATTENDANCE_STATUSES);

/** Likert 1..5 of manual criteria. */
export const LIKERT = [
  { value: "1", label: "۱ — خیلی ضعیف" },
  { value: "2", label: "۲ — ضعیف" },
  { value: "3", label: "۳ — متوسط" },
  { value: "4", label: "۴ — خوب" },
  { value: "5", label: "۵ — عالی" },
] as const;
