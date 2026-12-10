import { beforeEach, expect, it } from "vitest";
import { loadUserFromToken } from "@/lib/auth/session";
import { db } from "@/lib/db";
import type { XlsxBook } from "@/lib/xlsx-read";
import { importWorkbook } from "@/modules/data-import";
import { createUser, freshDb } from "../support/api";

beforeEach(freshDb);

it("previews, persists and reimports a course without duplicating it", async () => {
  const { cookie } = await createUser("super_admin");
  const user = await loadUserFromToken(cookie.split("=")[1]);
  expect(user).toBeTruthy();
  const options = { user: user!, file: "test.xlsx", dryRun: false };
  const book: XlsxBook = new Map([
    [
      "دوره‌ها",
      [
        ["عنوان دوره", "نوع یادگیری", "شیوه‌ی اجرا", "مدت (ساعت)"],
        ["دوره آزمایشی", "رسمی", "حضوری", "۱۲"],
      ],
    ],
  ]);

  const preview = await importWorkbook(book, { ...options, dryRun: true });
  expect(preview).toMatchObject({ written: false, lines: [{ kind: "created" }] });
  expect(await db.learningCourse.count()).toBe(0);

  const first = await importWorkbook(book, options);
  expect(first).toMatchObject({ written: true, lines: [{ kind: "created" }] });
  const repeat = await importWorkbook(book, options);
  expect(repeat).toMatchObject({ written: true, lines: [{ kind: "skipped" }] });
  expect(await db.learningCourse.findMany({ select: { title: true } })).toEqual([{ title: "دوره آزمایشی" }]);
});
