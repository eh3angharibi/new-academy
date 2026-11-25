/**
 * Paths, fixed scales and date rules of «گواهینامه‌ی شایستگی‌های حرفه‌ای» (D-1001, D-1010). Client-safe;
 * DB CHECKs accept only these values.
 */
import { addDays, dateToJalali, jalaliMonthLength, jalaliToDate } from "@/lib/date-fa";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";

export const CERTS_HREF = "/admin/organizing/certificates";
export const CERTS_API = "/api/admin/certificates";
export const CERTS_TITLE = "گواهینامه‌های شایستگی‌های حرفه‌ای";
export const CERT_NAME = "گواهینامه‌ی شایستگی‌های حرفه‌ای";
/** Public inquiry page reached from the QR code. */
export const VERIFY_PATH = "/verify/certificate";
/** Bylaws 7-1: three years. */
export const VALIDITY_YEARS = 3;
/** The monitoring file opens six months before the end of validity (D-1004). */
export const EXPIRING_DAYS = 183;

/** List filters (`?state=`). */
export const CERT_FILTERS = [
  { value: "all", label: "همه" },
  { value: "pending", label: "در انتظار صدور" },
  { value: "valid", label: "معتبر" },
  { value: "expiring", label: "رو به انقضا (۶ ماه)" },
  { value: "expired", label: "منقضی" },
  { value: "ended", label: "ارتقا/تنزل/ابطال" },
] as const;

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

/** Stored statuses. */
export const CERT_STATUSES = [
  { value: "pending", label: "در انتظار صدور", tone: "warning" },
  { value: "valid", label: "معتبر", tone: "success" },
  { value: "upgraded", label: "ارتقایافته", tone: "primary" },
  { value: "downgraded", label: "تنزل‌یافته", tone: "warning" },
  { value: "revoked", label: "ابطال‌شده", tone: "danger" },
] as const;
export type CertStatus = (typeof CERT_STATUSES)[number]["value"];
export const CERT_STATUS_VALUES = valuesOf(CERT_STATUSES);
export const certStatusOf = finder(CERT_STATUSES);

/** What the user sees: the stored status plus «منقضی» for a valid certificate past its end. */
export const CERT_STATES = [...CERT_STATUSES, { value: "expired", label: "منقضی", tone: "neutral" }] as const;
export type CertState = (typeof CERT_STATES)[number]["value"];
export const certStateOf = finder(CERT_STATES);

export const certState = (status: string, expiresAt: string | null, today: string): CertState =>
  status === "valid" && expiresAt && expiresAt < today ? "expired" : (status as CertState);

/** Changes after issue; `issued` is written by the issue step. */
export const CERT_EVENT_KINDS = [
  { value: "issued", label: "صدور", tone: "success" },
  { value: "renewed", label: "تمدید", tone: "success" },
  { value: "upgraded", label: "ارتقا", tone: "primary" },
  { value: "downgraded", label: "تنزل سطح", tone: "warning" },
  { value: "revoked", label: "ابطال", tone: "danger" },
] as const;
export type CertEventKind = (typeof CERT_EVENT_KINDS)[number]["value"];
export const certEventKindOf = finder(CERT_EVENT_KINDS);
export const CERT_ACTIONS = ["renewed", "upgraded", "downgraded", "revoked"] as const;
export type CertAction = (typeof CERT_ACTIONS)[number];

/** Certificates exist only for the managerial levels 1..3. */
export const CERT_LEVELS = MANAGEMENT_LEVELS.filter((l) => l.managerial);
export const CERT_LEVEL_OPTIONS = CERT_LEVELS.map((l) => ({ value: String(l.value), label: l.label }));

/** The same Jalali day `years` later (30 Esfand → 29 Esfand in a common year). */
export function addJalaliYears(d: Date, years: number): Date {
  const j = dateToJalali(d);
  const jy = j.jy + years;
  return jalaliToDate({ jy, jm: j.jm, jd: Math.min(j.jd, jalaliMonthLength(jy, j.jm)) });
}

/** Last valid day of a validity that starts on `start` (inclusive, D-1010). */
export const validityEnd = (start: Date) => addDays(addJalaliYears(start, VALIDITY_YEARS), -1);

/** «1405-0007»: Jalali year of issue + sequence in that year. */
export const certNumber = (year: number, seq: number) => `${year}-${String(seq).padStart(4, "0")}`;
