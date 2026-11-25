/**
 * Paths and fixed scales of expert cores (D-1013..D-1015). Client-safe; DB CHECKs accept only these
 * values.
 */
import { managementLevelLabel } from "@/modules/job-titles/levels";

export const CORES_HREF = "/admin/organizing/cores";
export const CORES_API = "/api/admin/cores";
export const CORES_TITLE = "هسته‌های تخصصی مدیران";
export const MEMBERSHIPS_API = "/api/admin/core-memberships";
export const PROGRAMS_API = "/api/admin/core-programs";
export const PROPOSALS_API = "/api/admin/core-proposals";

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;
export const optionsOf = (list: readonly Option[]) => list.map((o) => ({ value: o.value, label: o.label }));

export const MEMBERSHIP_STATUSES = [
  { value: "active", label: "فعال", tone: "success" },
  { value: "suspended", label: "معلق", tone: "warning" },
  { value: "ended", label: "پایان‌یافته", tone: "neutral" },
] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]["value"];
export const membershipStatusOf = finder(MEMBERSHIP_STATUSES);
/** Statuses a person can set by hand; «پایان‌یافته» follows the certificate (D-1013). */
export const MANUAL_MEMBERSHIP_VALUES = ["active", "suspended"] as const;

export const PROGRAM_KINDS = [
  { value: "meeting", label: "جلسه‌ی هسته", tone: "primary" },
  { value: "workshop", label: "کارگاه", tone: "info" },
  { value: "experience", label: "انتقال تجربه", tone: "success" },
  { value: "networking", label: "شبکه‌سازی", tone: "neutral" },
  { value: "visit", label: "بازدید", tone: "neutral" },
  { value: "other", label: "سایر", tone: "neutral" },
] as const;
export type ProgramKind = (typeof PROGRAM_KINDS)[number]["value"];
export const PROGRAM_KIND_VALUES = valuesOf(PROGRAM_KINDS);
export const programKindOf = finder(PROGRAM_KINDS);

export const PROGRAM_STATUSES = [
  { value: "planned", label: "برنامه‌ریزی‌شده", tone: "info" },
  { value: "held", label: "برگزارشده", tone: "success" },
  { value: "cancelled", label: "لغوشده", tone: "danger" },
] as const;
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number]["value"];
export const PROGRAM_STATUS_VALUES = valuesOf(PROGRAM_STATUSES);
export const programStatusOf = finder(PROGRAM_STATUSES);

export const ATTENDEE_STATUSES = [
  { value: "invited", label: "دعوت‌شده", tone: "info" },
  { value: "present", label: "حاضر", tone: "success" },
  { value: "absent", label: "غایب", tone: "danger" },
  { value: "excused", label: "غیبت موجه", tone: "neutral" },
] as const;
export type AttendeeStatus = (typeof ATTENDEE_STATUSES)[number]["value"];
export const ATTENDEE_STATUS_VALUES = valuesOf(ATTENDEE_STATUSES);
export const attendeeStatusOf = finder(ATTENDEE_STATUSES);

export const PROPOSAL_KINDS = [
  { value: "proposal", label: "پیشنهاد", tone: "primary" },
  { value: "challenge", label: "چالش", tone: "warning" },
  { value: "topic", label: "موضوع", tone: "neutral" },
] as const;
export type ProposalKind = (typeof PROPOSAL_KINDS)[number]["value"];
export const PROPOSAL_KIND_VALUES = valuesOf(PROPOSAL_KINDS);
export const proposalKindOf = finder(PROPOSAL_KINDS);

export const PROPOSAL_STATUSES = [
  { value: "submitted", label: "ثبت‌شده", tone: "neutral" },
  { value: "referred", label: "ارجاع به کمیته‌ی عالی", tone: "info" },
  { value: "approved", label: "تأییدشده", tone: "success" },
  { value: "rejected", label: "ردشده", tone: "danger" },
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number]["value"];
export const PROPOSAL_STATUS_VALUES = valuesOf(PROPOSAL_STATUSES);
export const proposalStatusOf = finder(PROPOSAL_STATUSES);

export const ALL_LEVELS_LABEL = "همه‌ی سطوح";
export const coreLevelLabel = (level: number | null) =>
  level === null ? ALL_LEVELS_LABEL : managementLevelLabel(level);

/** «هسته‌ی تخصصی مالی» / «هسته‌ی تخصصی مالی — سطح ارشد». */
export const defaultCoreTitle = (familyName: string, level: number | null) =>
  `هسته‌ی تخصصی ${familyName}${level === null ? "" : ` — سطح ${managementLevelLabel(level)}`}`;

/** A core covers a certificate of `level` when it has no level or the same one (D-1002). */
export const coreCovers = (coreLevel: number | null, level: number) =>
  coreLevel === null || coreLevel === level;
