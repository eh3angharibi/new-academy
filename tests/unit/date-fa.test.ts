import { describe, expect, it } from "vitest";
import {
  dateToJalali,
  formatDateFa,
  formatJalaliString,
  isJalaliLeapYear,
  isValidJalali,
  jalaliMonthLength,
  jalaliToDate,
  parseJalaliString,
  toGregorian,
  toJalali,
} from "@/lib/date-fa";

describe("Jalali conversion", () => {
  it.each([
    [2024, 3, 20, 1403, 1, 1],
    [2025, 3, 21, 1404, 1, 1],
    [2016, 1, 1, 1394, 10, 11],
    [1979, 2, 11, 1357, 11, 22],
    [2026, 11, 20, 1405, 8, 29],
  ])("%i-%i-%i ↔ %i/%i/%i", (gy, gm, gd, jy, jm, jd) => {
    expect(toJalali(gy, gm, gd)).toEqual({ jy, jm, jd });
    expect(toGregorian(jy, jm, jd)).toEqual({ gy, gm, gd });
  });

  it("knows leap years and month lengths", () => {
    expect(isJalaliLeapYear(1403)).toBe(true);
    expect(isJalaliLeapYear(1404)).toBe(false);
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
    expect(jalaliMonthLength(1404, 1)).toBe(31);
    expect(jalaliMonthLength(1404, 7)).toBe(30);
  });

  it("validates dates", () => {
    expect(isValidJalali(1404, 12, 30)).toBe(false);
    expect(isValidJalali(1403, 12, 30)).toBe(true);
    expect(isValidJalali(1403, 13, 1)).toBe(false);
  });

  it.each([
    [1.5, 1],
    [1, 1.5],
  ])("rejects fractional calendar components (%s, %s)", (month, day) => {
    expect(isValidJalali(1403, month, day)).toBe(false);
  });
});

describe("parse/format", () => {
  it("parses Persian-digit strings", () => {
    expect(parseJalaliString("۱۴۰۳/۰۵/۰۹")).toEqual({ jy: 1403, jm: 5, jd: 9 });
    expect(parseJalaliString("1403-5-9")).toEqual({ jy: 1403, jm: 5, jd: 9 });
    expect(parseJalaliString("1404/12/30")).toBeNull();
    expect(parseJalaliString("garbage")).toBeNull();
    expect(parseJalaliString("2024-07-30")).toBeNull();
  });

  it("round-trips through UTC dates", () => {
    const d = jalaliToDate({ jy: 1403, jm: 5, jd: 9 });
    expect(d.toISOString()).toBe("2024-07-30T00:00:00.000Z");
    expect(dateToJalali(d)).toEqual({ jy: 1403, jm: 5, jd: 9 });
    expect(formatJalaliString({ jy: 1403, jm: 5, jd: 9 })).toBe("1403/05/09");
  });

  it("formats with Intl persian calendar", () => {
    expect(formatDateFa("2024-07-30T00:00:00Z")).toBe("۱۴۰۳/۰۵/۰۹");
    expect(formatDateFa(null)).toBe("—");
    expect(formatDateFa("not a date")).toBe("—");
  });
});
