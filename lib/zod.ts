/**
 * Project-wide zod instance with Persian messages and shared field builders.
 * Import `z` and the field helpers from here (never from "zod" directly) so client and
 * server validation share one configuration.
 */
import { z } from "zod";
import { jalaliToDate, parseJalaliString } from "./date-fa";
import { normalizeMobile, parseNumber, toEnglishDigits } from "./normalize";

const fa = (n: number | bigint) => new Intl.NumberFormat("fa-IR").format(Number(n));

z.config(z.locales.fa());
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        if (issue.input === undefined || issue.input === null || issue.input === "")
          return "این فیلد الزامی است";
        return "مقدار وارد شده معتبر نیست";
      case "too_small":
        if (issue.origin === "string")
          return Number(issue.minimum) <= 1
            ? "این فیلد الزامی است"
            : `حداقل ${fa(issue.minimum)} کاراکتر وارد کنید`;
        if (issue.origin === "array" || issue.origin === "set")
          return `حداقل ${fa(issue.minimum)} مورد انتخاب کنید`;
        return `مقدار باید حداقل ${fa(issue.minimum)} باشد`;
      case "too_big":
        if (issue.origin === "string") return `حداکثر ${fa(issue.maximum)} کاراکتر مجاز است`;
        if (issue.origin === "array" || issue.origin === "set")
          return `حداکثر ${fa(issue.maximum)} مورد مجاز است`;
        return `مقدار باید حداکثر ${fa(issue.maximum)} باشد`;
      case "invalid_format":
        if (issue.format === "email") return "ایمیل معتبر نیست";
        if (issue.format === "uuid") return "شناسه معتبر نیست";
        return "قالب مقدار وارد شده معتبر نیست";
      case "invalid_value":
        return "گزینه‌ی انتخاب‌شده معتبر نیست";
      default:
        return undefined;
    }
  },
});

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null || (typeof v === "string" && v.trim() === "") ? undefined : v;

/** Trimmed required text. */
export const zText = (max = 200) => z.string().trim().min(1).max(max);

/** Trimmed optional text; empty string becomes null. */
export const zOptionalText = (max = 2000) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : (v ?? null)),
    z.string().max(max).nullable(),
  );

/** Iranian mobile, normalized to 09XXXXXXXXX. */
export const zMobile = () =>
  z.preprocess(
    (v) => (typeof v === "string" ? (normalizeMobile(v) ?? v) : v),
    z.string().regex(/^09\d{9}$/, "شماره موبایل باید به شکل ۰۹XXXXXXXXX باشد"),
  );

export const zOptionalMobile = () =>
  z.preprocess(
    (v) => {
      const e = emptyToUndefined(v);
      return typeof e === "string" ? (normalizeMobile(e) ?? e) : (e ?? null);
    },
    z
      .string()
      .regex(/^09\d{9}$/, "شماره موبایل باید به شکل ۰۹XXXXXXXXX باشد")
      .nullable(),
  );

/** Ten-digit national ID (کد ملی); optional. */
export const zOptionalNationalId = () =>
  z.preprocess(
    (v) => {
      const e = emptyToUndefined(v);
      return typeof e === "string" ? toEnglishDigits(e).trim() : (e ?? null);
    },
    z
      .string()
      .regex(/^\d{10}$/, "کد ملی باید ۱۰ رقم باشد")
      .nullable(),
  );

/** Number from number or Persian-digit string; optional → null. */
export const zOptionalNumber = (min?: number, max?: number) => {
  let n = z.number();
  if (min !== undefined) n = n.min(min);
  if (max !== undefined) n = n.max(max);
  return z.preprocess(
    (v) => (emptyToUndefined(v) === undefined ? null : (parseNumber(v) ?? v)),
    n.nullable(),
  );
};

export const zNumber = (min?: number, max?: number) => {
  let n = z.number();
  if (min !== undefined) n = n.min(min);
  if (max !== undefined) n = n.max(max);
  return z.preprocess((v) => (emptyToUndefined(v) === undefined ? undefined : (parseNumber(v) ?? v)), n);
};

export const zInt = (min?: number, max?: number) =>
  zNumber(min, max).pipe(z.number().int("عدد باید صحیح باشد"));

export const zId = () => z.uuid();
export const zOptionalId = () => z.preprocess((v) => emptyToUndefined(v) ?? null, z.uuid().nullable());
export const zIdArray = () => z.array(z.uuid()).default([]);

export const zBool = () =>
  z.preprocess(
    (v) => (v === "true" || v === "1" || v === "on" ? true : v === "false" || v === "0" ? false : v),
    z.boolean(),
  );

/** Date input: ISO string, Date, or Jalali «1403/05/09». Output: Date (UTC). */
const toDateValue = (v: unknown) => {
  const e = emptyToUndefined(v);
  if (e === undefined) return undefined;
  if (e instanceof Date) return e;
  if (typeof e === "string") {
    const j = parseJalaliString(e);
    if (j) return jalaliToDate(j);
    const d = new Date(e);
    return Number.isNaN(d.getTime()) ? e : d;
  }
  return e;
};

export const zDate = () => z.preprocess(toDateValue, z.date({ error: "تاریخ معتبر نیست" }));
export const zOptionalDate = () =>
  z.preprocess((v) => toDateValue(v) ?? null, z.date({ error: "تاریخ معتبر نیست" }).nullable());

export const zSortOrder = () => zInt(0, 1_000_000).default(0);

/** Absolute http(s) link (no `javascript:` or other schemes). */
export const zUrl = (max = 1000) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((v) => {
      try {
        return ["http:", "https:"].includes(new URL(v).protocol);
      } catch {
        return false;
      }
    }, "نشانی باید با http:// یا https:// شروع شود");

/** Optional `zUrl`; empty string becomes null. */
export const zOptionalUrl = (max = 1000) =>
  z.preprocess((v) => emptyToUndefined(v) ?? null, zUrl(max).nullable());

/** `^[a-z][a-z0-9_]*$` keys (role slug, dynamic field nameKey). */
export const zSlug = (max = 64) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[a-z][a-z0-9_]*$/, "فقط حروف کوچک انگلیسی، عدد و _ (شروع با حرف) مجاز است");

export { z };
