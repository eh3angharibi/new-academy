import { expect, test } from "@playwright/test";
import { choose, loginAs } from "./helpers";

test.setTimeout(180_000);

/**
 * Every list / form page of learning (phase 8), organizing (phase 9) and the dashboard renders
 * for the super admin: no HTTP error, a page heading, and no error boundary or 403 page.
 * (Phase 6–7 pages are covered by assessment.spec.ts.)
 */
const PAGES = [
  "/admin",
  "/admin/learning",
  "/admin/learning/courses",
  "/admin/learning/courses/new",
  "/admin/learning/courses/coverage",
  "/admin/learning/paths",
  "/admin/learning/paths/new",
  "/admin/learning/plans",
  "/admin/learning/plans/new",
  "/admin/learning/runs",
  "/admin/learning/runs/new",
  "/admin/organizing/decisions",
  "/admin/organizing/decisions/new",
  "/admin/organizing/certificates",
  "/admin/organizing/certificates/new",
  "/admin/organizing/cores",
  "/admin/organizing/cores/new",
  "/admin/organizing/succession",
  "/admin/organizing/succession/new",
  "/admin/organizing/succession/report",
];

test("learning, organizing and dashboard pages render for the super admin", async ({ page }) => {
  await loginAs(page, "super_admin");
  for (const path of PAGES) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
    await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" }), path).toHaveCount(0);
    await expect(page.getByRole("button", { name: "تلاش دوباره" }), path).toHaveCount(0);
  }
});

test("admin records a council decision and sees it in the details popup", async ({ page }) => {
  const subject = `مصوبه‌ی آزمون ${String(Date.now()).slice(-5)}`;
  await loginAs(page, "super_admin");
  await page.goto("/admin/organizing/decisions");
  await page.getByRole("link", { name: "مصوبه‌ی جدید" }).click();

  // Saving empty shows Persian required errors and stays on the form.
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page).toHaveURL(/\/admin\/organizing\/decisions\/new/);

  await choose(page, "مرجع", "شورای سیاست‌گذاری");
  await page.getByRole("textbox", { name: "شماره‌ی مصوبه / نامه" }).fill("۱۴۰۵/۷");
  const date = page.getByRole("textbox", { name: "تاریخ" });
  await date.fill("1405/01/10");
  await date.press("Enter");
  await page.getByRole("textbox", { name: "موضوع" }).fill(subject);
  await page.getByRole("button", { name: "ذخیره" }).click();

  await expect(page).toHaveURL(/\/admin\/organizing\/decisions$/, { timeout: 30_000 });
  await page.getByRole("button", { name: subject, exact: true }).click();
  await expect(page.getByRole("dialog").getByText("شورای سیاست‌گذاری").first()).toBeVisible();
});

test("viewer cannot open learning or organizing", async ({ page }) => {
  await loginAs(page, "viewer");
  for (const path of ["/admin/learning/courses", "/admin/organizing/certificates"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" }), path).toBeVisible();
  }
});
