/**
 * Fixed scales and paths of assessment-centre finance (step 7f, D-1401..D-1408). Client-safe; DB
 * CHECKs accept only these values.
 */
import { formatNumberFa } from "@/lib/date-fa";
import { AC_HREF } from "@/modules/assessment-centers/kinds";

export const CONTRACTS_HREF = `${AC_HREF}/contracts`;
export const CONTRACTS_API = "/api/admin/assessment-contracts";
export const COSTS_API = "/api/admin/assessment-costs";
export const costsHref = (centerId: string) => `${AC_HREF}/${centerId}/costs`;
export const contractFileHref = (contractId: string, uploadId: string) =>
  `${CONTRACTS_API}/${contractId}/files/${uploadId}`;

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone?: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

/** Amounts are whole units of the currency; totals never mix currencies (D-1401). */
export const CURRENCIES = [
  { value: "IRR", label: "ریال" },
  { value: "USD", label: "دلار آمریکا" },
  { value: "EUR", label: "یورو" },
] as const;
export type Currency = (typeof CURRENCIES)[number]["value"];
export const CURRENCY_VALUES = valuesOf(CURRENCIES);
export const currencyOf = finder(CURRENCIES);
export const formatMoney = (amount: number | null | undefined, currency: string) =>
  amount === null || amount === undefined ? "—" : `${formatNumberFa(amount)} ${currencyOf(currency).label}`;

export const CONTRACT_STATUSES = [
  { value: "draft", label: "پیش‌نویس", tone: "neutral" },
  { value: "active", label: "منعقد / در حال اجرا", tone: "primary" },
  { value: "settled", label: "تسویه‌شده", tone: "success" },
  { value: "terminated", label: "فسخ‌شده", tone: "warning" },
  { value: "cancelled", label: "لغوشده", tone: "danger" },
] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]["value"];
export const CONTRACT_STATUS_VALUES = valuesOf(CONTRACT_STATUSES);
export const contractStatusOf = finder(CONTRACT_STATUSES);

export const COST_KINDS = [
  { value: "direct", label: "هزینه‌ی مستقیم فرد", tone: "info" },
  { value: "shared", label: "هزینه‌ی مشترک کانون", tone: "primary" },
] as const;
export type CostKind = (typeof COST_KINDS)[number]["value"];
export const COST_KIND_VALUES = valuesOf(COST_KINDS);
export const costKindOf = finder(COST_KINDS);

export const COST_CATEGORIES = [
  { value: "assessment_test", label: "آزمون / ارزیابی اختصاصی" },
  { value: "assessor_fee", label: "حق‌الزحمه‌ی ارزیابان" },
  { value: "venue", label: "محل برگزاری" },
  { value: "execution", label: "خدمات اجرایی" },
  { value: "catering", label: "پذیرایی و اسکان" },
  { value: "materials", label: "ابزار و لوازم" },
  { value: "other", label: "سایر" },
] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number]["value"];
export const COST_CATEGORY_VALUES = valuesOf(COST_CATEGORIES);
export const costCategoryOf = finder(COST_CATEGORIES);

/** How a shared cost reaches the candidates (D-1404). */
export const SHARE_METHODS = [
  { value: "equal", label: "تقسیم مساوی بین افراد انتخاب‌شده" },
  { value: "manual", label: "مبلغ دستیِ تأییدشده برای هر فرد" },
] as const;
export type ShareMethod = (typeof SHARE_METHODS)[number]["value"];
export const SHARE_METHOD_VALUES = valuesOf(SHARE_METHODS);
export const shareMethodOf = finder(SHARE_METHODS);

export const COST_STATUSES = [
  { value: "active", label: "فعال", tone: "success" },
  { value: "void", label: "باطل‌شده", tone: "danger" },
] as const;
export type CostStatus = (typeof COST_STATUSES)[number]["value"];
export const COST_STATUS_VALUES = valuesOf(COST_STATUSES);
export const costStatusOf = finder(COST_STATUSES);

/** Candidate statuses pre-selected for a new shared cost (people who took part). */
export const DEFAULT_SHARE_STATUSES = ["present", "assessed", "finalized"];
