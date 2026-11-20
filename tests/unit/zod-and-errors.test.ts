import { describe, expect, it } from "vitest";
import { AppError, mapPrismaError, registerFieldLabels, registerTableLabels, toAppError } from "@/lib/errors";
import { toCsv } from "@/lib/csv";
import {
  z,
  zDate,
  zMobile,
  zOptionalNationalId,
  zOptionalNumber,
  zOptionalText,
  zSlug,
  zText,
} from "@/lib/zod";

describe("zod helpers", () => {
  it("gives Persian required messages", () => {
    const r = z.object({ name: zText() }).safeParse({ name: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("این فیلد الزامی است");
    const missing = z.object({ name: zText() }).safeParse({});
    expect(missing.error?.issues[0].message).toBe("این فیلد الزامی است");
  });

  it("normalizes mobiles and national ids", () => {
    expect(zMobile().parse("۰۹۱۲۱۲۳۴۵۶۷")).toBe("09121234567");
    expect(zMobile().safeParse("123").success).toBe(false);
    expect(zOptionalNationalId().parse("")).toBeNull();
    expect(zOptionalNationalId().parse("۰۴۹۹۳۷۰۸۹۹")).toBe("0499370899");
    expect(zOptionalNationalId().safeParse("12").success).toBe(false);
  });

  it("parses optional numbers and text", () => {
    expect(zOptionalNumber(0, 100).parse("۷۵٫۵")).toBe(75.5);
    expect(zOptionalNumber(0, 100).parse("")).toBeNull();
    expect(zOptionalNumber(0, 100).safeParse("150").success).toBe(false);
    expect(zOptionalText().parse("  ")).toBeNull();
    expect(zOptionalText().parse(" a ")).toBe("a");
  });

  it("accepts Jalali and ISO dates", () => {
    expect(zDate().parse("1403/05/09").toISOString()).toBe("2024-07-30T00:00:00.000Z");
    expect(zDate().parse("2024-07-30").toISOString()).toBe("2024-07-30T00:00:00.000Z");
    expect(zDate().safeParse("nope").success).toBe(false);
  });

  it("validates slugs", () => {
    expect(zSlug().safeParse("holding_admin").success).toBe(true);
    expect(zSlug().safeParse("1abc").success).toBe(false);
    expect(zSlug().safeParse("Abc").success).toBe(false);
  });
});

describe("error mapping", () => {
  registerTableLabels({ companies: "شرکت‌ها", company_people: "افراد شرکت" });
  registerFieldLabels({ short_name: "نام کوتاه" });

  it("maps unique violations (adapter shape) to 409 with field errors", () => {
    const e = mapPrismaError({
      code: "P2002",
      meta: { driverAdapterError: { cause: { constraint: { fields: ['"short_name"'] } } } },
    });
    expect(e?.status).toBe(409);
    expect(e?.message).toContain("نام کوتاه");
    expect(e?.fieldErrors).toEqual({ shortName: "این مقدار تکراری است" });
  });

  it("derives unique columns from Prisma 7 constraint names", () => {
    const e = mapPrismaError({
      code: "P2002",
      meta: {
        driverAdapterError: {
          cause: { constraint: { index: "companies_holding_id_short_name_key" }, table: "companies" },
        },
      },
    });
    expect(e?.status).toBe(409);
    expect(e?.message).toContain("نام کوتاه");
    expect(e?.fieldErrors).toEqual({ shortName: "این مقدار تکراری است" });
  });

  it("maps FK violations to a Persian 'used in' message using the longest table prefix", () => {
    const e = mapPrismaError({
      code: "P2003",
      meta: { driverAdapterError: { cause: { constraint: { index: "company_people_company_id_fkey" } } } },
    });
    expect(e?.status).toBe(409);
    expect(e?.message).toContain("افراد شرکت");
  });

  it("never leaks unknown error messages", () => {
    const e = toAppError(new Error("connection string password=secret"));
    expect(e.status).toBe(500);
    expect(e.message).not.toContain("secret");
  });

  it("keeps AppError as-is and converts ZodError to 400", () => {
    expect(toAppError(new AppError(403, "x")).status).toBe(403);
    const zr = z.object({ a: zText() }).safeParse({});
    const e = toAppError(zr.error);
    expect(e.status).toBe(400);
    expect(e.fieldErrors?.a).toBe("این فیلد الزامی است");
  });
});

describe("csv", () => {
  it("adds BOM, escapes, and neutralizes formulas", () => {
    const csv = toCsv(
      [{ a: 'x,"y"', b: "=SUM(A1)" }],
      [
        { header: "الف", value: (r) => r.a },
        { header: "ب", value: (r) => r.b },
      ],
    );
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"x,""y"""');
    expect(csv).toContain("'=SUM(A1)");
  });
});
