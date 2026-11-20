import { expect, test } from "@playwright/test";

test("home page is RTL Persian with the three panels", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.getByRole("heading", { name: "مرکز رشد و توسعه مدیریت" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "انتخاب پنل" });
  await expect(nav.getByRole("link")).toHaveCount(3);
});

test("unknown routes show the Persian 404 page", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "صفحه یافت نشد" })).toBeVisible();
});

test("all error status pages share one design", async ({ page }) => {
  for (const [code, title] of [
    ["403", "دسترسی غیرمجاز"],
    ["429", "درخواست‌های زیاد"],
    ["503", "سرویس در دسترس نیست"],
  ] as const) {
    await page.goto(`/errors/${code}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
});

test("health endpoint reports database connectivity", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect((await res.json()).status).toBe("ok");
});
