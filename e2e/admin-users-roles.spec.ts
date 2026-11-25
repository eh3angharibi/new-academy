import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers";

test("super admin manages users: create, view, edit, duplicate error, delete", async ({ page }) => {
  await loginAs(page, "super_admin");
  await page.goto("/admin/users/new");
  const mobile = `0918${String(Date.now()).slice(-7)}`;
  await page.getByLabel(/^نام\s*\*?$/).fill("پویا");
  await page.getByLabel("نام خانوادگی").fill("کریمی");
  await page.getByLabel("شماره موبایل").fill(mobile);
  await page.getByLabel("رمز عبور").fill("Abcd12345");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: "پویا کریمی" })).toBeVisible();

  await page.getByRole("link", { name: "ویرایش" }).click();
  await page.getByLabel(/^نام\s*\*?$/).fill("پویان");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: "پویان کریمی" })).toBeVisible();

  // Duplicate mobile → Persian 409 on the field.
  await page.goto("/admin/users/new");
  await page.getByLabel(/^نام\s*\*?$/).fill("تکراری");
  await page.getByLabel("نام خانوادگی").fill("تست");
  await page.getByLabel("شماره موبایل").fill(mobile);
  await page.getByLabel("رمز عبور").fill("Abcd12345");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("این مقدار تکراری است")).toBeVisible();

  await page.goto("/admin/users");
  await page.getByLabel("جست‌وجو در جدول").fill("پویان");
  await page.getByRole("button", { name: /حذف کاربر «پویان کریمی»/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "حذف" }).click();
  await expect(page.getByText("کاربر حذف شد")).toBeVisible();
  await expect(page.getByText("نتیجه‌ای یافت نشد")).toBeVisible();
});

test("super admin creates a role with permissions; super-only keys are locked", async ({ page }) => {
  await loginAs(page, "super_admin");
  await page.goto("/admin/roles/new");
  const slug = `role_${Date.now()}`;
  await page.getByLabel("نام نقش").fill("کارشناس آموزش");
  await page.getByLabel("شناسه (انگلیسی)").fill(slug);
  await expect(page.getByLabel("مدیریت کاربران")).toBeDisabled();
  await page.getByLabel("توسعه و یادگیری").check();
  await page.getByRole("button", { name: "ذخیره" }).click();
  // First save compiles the API route and the role page on a cold dev server.
  await expect(page.getByRole("heading", { name: "کارشناس آموزش" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("پنل مدیریت — توسعه و یادگیری")).toBeVisible();
});

test("holding admin sees the admin panel without super-only menus", async ({ page }) => {
  await loginAs(page, "holding_admin");
  await expect(page).toHaveURL(/\/admin$/);
  const menu = page.getByRole("navigation", { name: "منوی اصلی" });
  await expect(menu.getByRole("link", { name: "داشبورد" })).toBeVisible();
  // Menu groups start collapsed, so include hidden links: the item must be absent, not just folded.
  await expect(menu.getByRole("link", { name: "مدیریت کاربران", includeHidden: true })).toHaveCount(0);
  await page.goto("/admin/roles");
  await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
});

test("audit log records admin changes", async ({ page }) => {
  await loginAs(page, "super_admin");
  await page.goto("/admin/audit-log");
  await expect(page.getByRole("heading", { name: "گزارش تغییرات" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "ایجاد" }).first()).toBeVisible();
});

test("header: dark mode, clock/calendar and hamburger are remembered", async ({ page }) => {
  await loginAs(page, "super_admin");
  // Super admin lands on the panel chooser; the clock and sidebar belong to the panel shell.
  await page.goto("/admin");
  const html = page.locator("html");
  await page.getByTestId("theme-toggle").click();
  const theme = await html.getAttribute("data-theme");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", theme!);

  await page.getByTestId("header-clock").click();
  await expect(page.getByRole("dialog", { name: "تقویم" })).toBeVisible();
  await page.keyboard.press("Escape");

  const sidebar = page.locator(".app-sidebar");
  await expect(sidebar).toBeVisible();
  await page.getByTestId("menu-toggle").click();
  await expect(sidebar).toBeHidden();
  await page.reload();
  await expect(sidebar).toBeHidden();
  await page.getByTestId("menu-toggle").click();
  await expect(sidebar).toBeVisible();
});
