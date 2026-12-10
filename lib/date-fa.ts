/**
 * Jalali (Persian/Shamsi) calendar helpers.
 * Storage is always UTC (Date / ISO). Display uses Intl with the persian calendar.
 * Conversion follows the jalaali-js algorithm (Borkowski), valid for years -61..3177.
 */

export type JalaliDate = { jy: number; jm: number; jd: number };

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

/** Saturday-first week day short names. */
export const JALALI_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"] as const;

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
];

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

function jalCal(jy: number) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) throw new RangeError(`Invalid Jalali year ${jy}`);
  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export function toJalali(gy: number, gm: number, gd: number): JalaliDate {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy: number, jm: number, jd: number) {
  return d2g(j2d(jy, jm, jd));
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function isValidJalali(jy: number, jm: number, jd: number): boolean {
  return (
    Number.isInteger(jy) &&
    jy >= -61 &&
    jy <= 3177 &&
    Number.isInteger(jm) &&
    jm >= 1 &&
    jm <= 12 &&
    Number.isInteger(jd) &&
    jd >= 1 &&
    jd <= jalaliMonthLength(jy, jm)
  );
}

const TEHRAN = "Asia/Tehran";

/** Calendar parts of a Date as seen in Tehran (for picker/value logic). */
export function dateToJalali(date: Date): JalaliDate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TEHRAN,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return toJalali(get("year"), get("month"), get("day"));
}

/** Midnight UTC of the Gregorian day matching a Jalali date (date-only values). */
export function jalaliToDate(j: JalaliDate): Date {
  const { gy, gm, gd } = toGregorian(j.jy, j.jm, j.jd);
  return new Date(Date.UTC(gy, gm - 1, gd));
}

/** Today in Tehran as a date-only value (midnight UTC of that calendar day). */
export function todayDate(now: Date = new Date()): Date {
  return jalaliToDate(dateToJalali(now));
}

/** «2026-11-21» of a date-only value (or null), for DTOs, forms and comparisons. */
export function isoDate(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

/** Adds whole days to a date-only value. */
export function addDays(value: Date, days: number): Date {
  return new Date(value.getTime() + days * 86_400_000);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** «1403/05/09» (ASCII digits) — stable string form for inputs and CSV. */
export function formatJalaliString(j: JalaliDate): string {
  return `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`;
}

/**
 * Parses «1403/5/9», «۱۴۰۳-۰۵-۰۹», etc. Returns null when invalid.
 * Only years 1200..1599 are accepted so ISO strings («2024-07-30») are never misread.
 */
export function parseJalaliString(input: string): JalaliDate | null {
  const s = input.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).trim();
  const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(s);
  if (!m) return null;
  const j = { jy: Number(m[1]), jm: Number(m[2]), jd: Number(m[3]) };
  if (j.jy < 1200 || j.jy > 1599) return null;
  return isValidJalali(j.jy, j.jm, j.jd) ? j : null;
}

type DateInput = Date | string | number | null | undefined;

function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const dateFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TEHRAN,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dateTimeFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TEHRAN,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const longFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TEHRAN,
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** «۱۴۰۳/۰۵/۰۹» — or «—» for empty values. */
export function formatDateFa(value: DateInput, empty = "—"): string {
  const d = toDate(value);
  return d ? dateFmt.format(d) : empty;
}

/** «۱۴۰۳/۰۵/۰۹، ۱۴:۳۰» */
export function formatDateTimeFa(value: DateInput, empty = "—"): string {
  const d = toDate(value);
  return d ? dateTimeFmt.format(d) : empty;
}

/** «۹ مرداد ۱۴۰۳» */
export function formatDateLongFa(value: DateInput, empty = "—"): string {
  const d = toDate(value);
  return d ? longFmt.format(d) : empty;
}

const numberFmt = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });

export function formatNumberFa(value: number | null | undefined, empty = "—"): string {
  return value === null || value === undefined || Number.isNaN(value) ? empty : numberFmt.format(value);
}

const timeFmt = new Intl.DateTimeFormat("fa-IR", {
  timeZone: TEHRAN,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});
const weekdayLongFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TEHRAN,
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** «۱۴:۳۰:۰۵» (Tehran time) */
export function formatTimeFa(value: DateInput, empty = "—"): string {
  const d = toDate(value);
  return d ? timeFmt.format(d) : empty;
}

/** «پنجشنبه ۹ مرداد ۱۴۰۳» */
export function formatWeekdayDateFa(value: DateInput, empty = "—"): string {
  const d = toDate(value);
  return d ? weekdayLongFmt.format(d) : empty;
}
