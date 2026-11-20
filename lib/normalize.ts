const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Converts Persian/Arabic digits to ASCII digits. */
export function toEnglishDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (ch) => {
    const p = PERSIAN_DIGITS.indexOf(ch);
    return String(p >= 0 ? p : ARABIC_DIGITS.indexOf(ch));
  });
}

/** Converts ASCII digits to Persian digits (display only). */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Normalizes Arabic letter variants to their Persian forms and collapses whitespace. */
export function normalizePersianText(input: string): string {
  return input
    .replace(/ي/g, "ی")
    .replace(/ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[‌‏‎]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes a stored title/name: Arabic ي/ى/ك → Persian, collapses spaces, trims. «ة» is kept
 * («بقیةالله»); `searchKey` still treats it as «ه» for duplicates.
 * Unlike `normalizePersianText` it keeps the zero-width non-joiner («دانشگاه‌ها»).
 */
export function normalizeTitle(input: string): string {
  return input.replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/\s+/g, " ").trim();
}

/** Comparison key for search and duplicate detection: letter variants, digits, ZWNJ and case folded. */
export function searchKey(input: unknown): string {
  return normalizePersianText(toEnglishDigits(String(input ?? ""))).toLowerCase();
}

/**
 * Normalizes an Iranian mobile number to 09XXXXXXXXX.
 * Accepts +989..., 00989..., 989..., 9..., with Persian digits, spaces and dashes.
 * Returns null when the result is not a valid mobile.
 */
export function normalizeMobile(input: string | null | undefined): string | null {
  if (!input) return null;
  let s = toEnglishDigits(String(input)).replace(/[\s\-()]/g, "");
  if (s.startsWith("+98")) s = "0" + s.slice(3);
  else if (s.startsWith("0098")) s = "0" + s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
  else if (s.startsWith("9") && s.length === 10) s = "0" + s;
  return /^09\d{9}$/.test(s) ? s : null;
}

/** Normalizes a decimal string: Persian digits, «٫» and «,» as decimal separator. */
export function normalizeDecimal(input: string): string {
  return toEnglishDigits(input).replace(/[٫,]/g, ".").replace(/\s/g, "");
}

/** Parses user-typed numeric input; returns null for empty/invalid. */
export function parseNumber(input: unknown): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  if (typeof input !== "string") return null;
  const s = normalizeDecimal(input);
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Validates an Iranian national ID (کد ملی) including its check digit. */
export function isValidNationalId(input: string): boolean {
  const s = toEnglishDigits(input).trim();
  if (!/^\d{10}$/.test(s)) return false;
  if (/^(\d)\1{9}$/.test(s)) return false;
  const check = Number(s[9]);
  const sum = s
    .slice(0, 9)
    .split("")
    .reduce((acc, d, i) => acc + Number(d) * (10 - i), 0);
  const r = sum % 11;
  return r < 2 ? check === r : check === 11 - r;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round((n + Number.EPSILON) * f) / f;
}
