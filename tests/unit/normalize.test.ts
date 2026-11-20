import { describe, expect, it } from "vitest";
import {
  isValidNationalId,
  normalizeDecimal,
  normalizeMobile,
  normalizePersianText,
  normalizeTitle,
  parseNumber,
  round,
  searchKey,
  toEnglishDigits,
  toPersianDigits,
} from "@/lib/normalize";

describe("normalizeTitle / searchKey", () => {
  it("fixes Arabic letters and spacing but keeps the ZWNJ", () => {
    expect(normalizeTitle("  علي   رضا ")).toBe("علی رضا");
    expect(normalizeTitle("پاره‌وقت")).toBe("پاره‌وقت");
    expect(normalizeTitle("كارشناسي")).toBe("کارشناسی");
  });
  it("folds digits, letter variants, ZWNJ and case for comparison", () => {
    expect(searchKey("۱۴۰۵")).toBe(searchKey("1405"));
    expect(searchKey("علي")).toBe(searchKey("علی"));
    expect(searchKey("ABC")).toBe("abc");
    expect(searchKey(null)).toBe("");
  });
});

describe("digits", () => {
  it("converts Persian and Arabic digits to English", () => {
    expect(toEnglishDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(toEnglishDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    expect(toEnglishDigits("abc ۱۲")).toBe("abc 12");
  });
  it("converts English digits to Persian", () => {
    expect(toPersianDigits(1403)).toBe("۱۴۰۳");
  });
});

describe("normalizeMobile", () => {
  it.each([
    ["09121234567", "09121234567"],
    ["۰۹۱۲۱۲۳۴۵۶۷", "09121234567"],
    ["+989121234567", "09121234567"],
    ["00989121234567", "09121234567"],
    ["989121234567", "09121234567"],
    ["9121234567", "09121234567"],
    ["0912 123 4567", "09121234567"],
    ["0912-123-4567", "09121234567"],
  ])("%s → %s", (input, out) => expect(normalizeMobile(input)).toBe(out));

  it.each(["", "0912123456", "08121234567", "abc", "091212345678"])("rejects %s", (input) =>
    expect(normalizeMobile(input)).toBeNull(),
  );
});

describe("decimals and numbers", () => {
  it("normalizes decimal separators", () => {
    expect(normalizeDecimal("۱۲٫۵")).toBe("12.5");
    expect(normalizeDecimal("12,5")).toBe("12.5");
  });
  it("parses numbers", () => {
    expect(parseNumber("۷۵٫۲۵")).toBe(75.25);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("x")).toBeNull();
    expect(parseNumber(3)).toBe(3);
  });
  it("rounds to two digits", () => {
    expect(round(1.005)).toBe(1.01);
    expect(round(66.666666)).toBe(66.67);
  });
});

describe("normalizePersianText", () => {
  it("unifies Arabic letters and whitespace", () => {
    expect(normalizePersianText("  علي   كريمي ")).toBe("علی کریمی");
  });
});

describe("isValidNationalId", () => {
  it("validates the check digit", () => {
    expect(isValidNationalId("0499370899")).toBe(true);
    expect(isValidNationalId("0499370898")).toBe(false);
    expect(isValidNationalId("1111111111")).toBe(false);
    expect(isValidNationalId("123")).toBe(false);
  });
});
