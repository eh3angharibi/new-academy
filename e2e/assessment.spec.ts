import { expect, test } from "@playwright/test";
import { choose, loginAs } from "./helpers";

test.setTimeout(180_000);

/** Every page of the competency / assessment-centre / report-card sections renders (phase 6–7). */
const PAGES: [string, string][] = [
  ["/admin/competencies", "شایستگی‌ها"],
  ["/admin/competencies/new", "شایستگی جدید"],
  ["/admin/competencies/scales", "مقیاس‌های سطح‌بندی"],
  ["/admin/competencies/scales/new", "مقیاس جدید"],
  ["/admin/competencies/models", "مدل‌های شایستگی"],
  ["/admin/competencies/models/new", "مدل شایستگی جدید"],
  ["/admin/competencies/models/coverage", "پوشش مدل‌های شایستگی"],
  ["/admin/assessment-center", "کانون ارزیابی"],
  ["/admin/assessment-center/new", "کانون جدید"],
  ["/admin/assessment-center/assessors", "بانک ارزیابان"],
  ["/admin/assessment-center/assessors/new", "ارزیاب جدید"],
  ["/admin/assessment-center/tools", "بانک ابزار و تمرین"],
  ["/admin/assessment-center/tools/new", "ابزار / تمرین جدید"],
  ["/admin/assessment-center/review-criteria", "معیارهای کیفیت کانون"],
  ["/admin/assessment-results", "نتایج و کارنامه‌ها"],
];

test("assessment pages render for the super admin", async ({ page }) => {
  await loginAs(page, "super_admin");
  for (const [path, heading] of PAGES) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true }), path).toBeVisible();
  }
});

test("admin defines a competency with indicators and sees it in the details popup", async ({ page }) => {
  const name = `شایستگی آزمایشی ${String(Date.now()).slice(-5)}`;
  await loginAs(page, "super_admin");
  await page.goto("/admin/competencies");
  await page.getByRole("link", { name: "شایستگی جدید" }).click();
  await page.getByLabel(/^نام شایستگی\s*\*?$/).fill(name);
  await choose(page, "دسته", "عمومی");
  await page.getByRole("button", { name: "شاخص جدید" }).click();
  const indicator = page.getByLabel(/^شاخص\s*\*?$/);
  await indicator.fill("پیش از تصمیم گزینه‌ها را می‌سنجد");
  // A filled new row shows no stale «الزامی» error (it used to, until blur — and the click on
  // «ذخیره» then missed the button when the error line disappeared).
  await expect(page.getByText("این فیلد الزامی است")).toHaveCount(0);
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page).toHaveURL(/\/admin\/competencies$/, { timeout: 30_000 });
  await page.getByRole("button", { name, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("پیش از تصمیم گزینه‌ها را می‌سنجد")).toBeVisible();
});
