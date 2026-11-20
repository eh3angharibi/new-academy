import { describe, expect, it } from "vitest";
import { acceptAttr, DOCUMENT_MIMES, formatFileSize, IMAGE_MIMES, sniffMime } from "@/lib/file-types";
import { employmentStatusLabel } from "@/modules/people/constants";
import { personSchema } from "@/modules/people/schema";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe("sniffMime", () => {
  it("detects images and PDF by their bytes regardless of the name", () => {
    expect(sniffMime(bytes([0xff, 0xd8, 0xff, 0xe0]), "x.png")).toBe("image/jpeg");
    expect(sniffMime(bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a]), "a")).toBe("image/png");
    expect(sniffMime(bytes("RIFF", [0, 0, 0, 0], "WEBP"), "a.webp")).toBe("image/webp");
    expect(sniffMime(bytes("%PDF-1.7"), "cv.bin")).toBe("application/pdf");
  });

  it("needs a matching extension for Word containers and rejects the rest", () => {
    const zip = bytes([0x50, 0x4b, 0x03, 0x04]);
    expect(sniffMime(zip, "cv.DOCX")).toBe(DOCUMENT_MIMES[2]);
    expect(sniffMime(zip, "cv.zip")).toBeNull();
    const ole = bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    expect(sniffMime(ole, "cv.doc")).toBe("application/msword");
    expect(sniffMime(ole, "sheet.xls")).toBeNull();
    expect(sniffMime(bytes("<svg"), "a.png")).toBeNull();
    expect(sniffMime(bytes("MZ"), "a.jpg")).toBeNull();
  });

  it("builds accept attributes and Persian sizes", () => {
    expect(acceptAttr(IMAGE_MIMES)).toBe("image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp");
    expect(formatFileSize(1536 * 1024)).toBe("۱٫۵ مگابایت");
    expect(formatFileSize(10)).toBe("۱ کیلوبایت");
  });
});

describe("personSchema", () => {
  it("normalizes optional fields and digits", () => {
    const v = personSchema.parse({
      firstName: " علی ",
      lastName: "رضایی",
      nationalId: "۰۰۱۲۳۴۵۶۷۸",
      mobile: "+98 912 123 4567",
      age: "۳۵",
      tenureNote: "  ",
      genderId: "",
      photoId: null,
    });
    expect(v).toMatchObject({
      firstName: "علی",
      nationalId: "0012345678",
      mobile: "09121234567",
      age: 35,
      tenureNote: null,
      genderId: null,
      photoId: null,
      employmentStatus: "employed",
      isActive: true,
    });
  });

  it("rejects bad values with Persian messages", () => {
    const r = personSchema.safeParse({
      firstName: "",
      lastName: "x",
      nationalId: "123",
      mobile: "0912",
      age: "5",
      employmentStatus: "fired",
      countyId: "not-a-uuid",
    });
    expect(r.success).toBe(false);
    const fields = Object.fromEntries(r.error!.issues.map((i) => [i.path.join("."), i.message]));
    expect(fields.firstName).toBe("این فیلد الزامی است");
    expect(fields.nationalId).toBe("کد ملی باید ۱۰ رقم باشد");
    expect(fields.mobile).toContain("۰۹");
    expect(fields.age).toBeTruthy();
    expect(fields.employmentStatus).toBe("گزینه‌ی انتخاب‌شده معتبر نیست");
    expect(fields.countyId).toBeTruthy();
    expect(personSchema.safeParse({ firstName: "a", lastName: "b", age: "35.5" }).success).toBe(false);
  });

  it("labels employment statuses", () => {
    expect(employmentStatusLabel("retired")).toBe("بازنشسته");
    expect(employmentStatusLabel("x")).toBe("نامشخص");
  });
});
