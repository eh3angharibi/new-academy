import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/session";
import type { XlsxBook } from "@/lib/xlsx-read";
import { importWorkbook } from "@/modules/data-import";

const { createCourse, audit } = vi.hoisted(() => ({
  createCourse: vi.fn().mockResolvedValue({ id: "test-course" }),
  audit: vi.fn(),
}));
vi.mock("@/modules/learning-courses/service", () => ({ learningCourseService: { create: createCourse } }));
vi.mock("@/lib/audit", () => ({ logAdminChange: audit }));
vi.mock("@/lib/db", () => ({
  db: {
    competency: { findMany: async () => [] },
    jobFamily: { findMany: async () => [{ id: "test-family", name: "فنی" }] },
    learningCourse: { findMany: async () => [] },
  },
}));

const user: CurrentUser = {
  id: "test-user",
  firstName: "کاربر",
  lastName: "تست",
  fullName: "کاربر تست",
  mobile: "",
  role: { slug: "super_admin", name: "مدیر", isSuper: true },
  permissions: new Set(),
  panels: [],
};
const options = { user, file: "test.xlsx", dryRun: false };
const header = ["عنوان دوره *", "نوع یادگیری", "شیوه‌ی اجرا", "مدت (ساعت)"];
const course = ["دوره آزمایشی", "رسمی", "حضوری", "۱۲"];
const workbook = (...rows: string[][]): XlsxBook => new Map([["دوره‌ها", [header, ...rows]]]);

beforeEach(() => vi.clearAllMocks());

describe("course workbook import", () => {
  it("previews a valid course without writing", async () => {
    const result = await importWorkbook(workbook(course), { ...options, dryRun: true });
    expect(result).toMatchObject({ template: "05", written: false, lines: [{ kind: "created", row: 2 }] });
    expect(createCourse).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it("reports the original row number and withholds all writes when a later row is invalid", async () => {
    const result = await importWorkbook(
      workbook(course, [], ["دوره دوم", "رسمی", "حضوری", "نامعتبر"]),
      options,
    );
    expect(result).toMatchObject({
      written: false,
      lines: [
        { kind: "created", row: 2 },
        { kind: "error", row: 4 },
      ],
    });
    expect(createCourse).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it("writes once for duplicate rows and records the source row", async () => {
    const result = await importWorkbook(workbook(course, course), options);
    expect(result).toMatchObject({ written: true, lines: [{ kind: "created" }, { kind: "skipped" }] });
    expect(createCourse).toHaveBeenCalledTimes(1);
    expect(createCourse).toHaveBeenCalledWith(
      user,
      expect.objectContaining({ title: course[0], durationHours: 12 }),
    );
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        resourceId: "test-course",
        metadata: { source: "excel-import", file: "test.xlsx", sheet: "دوره‌ها", row: 2 },
      }),
    );
  });

  it("reports an orphan family link under the sheet containing it", async () => {
    const sheet = "گروه‌های شغلی دوره";
    const book = workbook(course);
    book.set(sheet, [
      ["عنوان دوره", "گروه شغلی"],
      ["دوره دیگر", "فنی"],
    ]);
    const result = await importWorkbook(book, options);
    expect(result.written).toBe(false);
    expect(result.lines).toContainEqual(expect.objectContaining({ kind: "error", sheet }));
    expect(createCourse).not.toHaveBeenCalled();
  });
});
