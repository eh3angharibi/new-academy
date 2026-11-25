import { expect, test } from "@playwright/test";
import { loginAs, plantOtpCode } from "./helpers";

test("protected pages redirect to login and come back after signing in", async ({ page }) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fadmin%2Fusers/);
  await loginAs(page, "super_admin", "/admin/users");
  await expect(page).toHaveURL(/\/admin\/users$/);
  await expect(page.getByRole("heading", { name: "مدیریت کاربران" })).toBeVisible();
});

test("wrong password shows a Persian error", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByLabel("شماره موبایل").fill("09120000001");
  await page.getByLabel("رمز عبور").fill("wrongpass1");
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(page.getByText("شماره موبایل یا رمز عبور اشتباه است")).toBeVisible();
});

test("client validation scrolls to and flags the first invalid field", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(page.getByText("شماره موبایل باید به شکل ۰۹XXXXXXXXX باشد")).toBeVisible();
});

test("OTP login: send a code, type it, land on the panel", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByRole("tab", { name: "با کد یکبارمصرف" }).click();
  await page.getByLabel("شماره موبایل").fill("09120000004");
  await page.getByRole("button", { name: "ارسال کد تأیید" }).click();
  await plantOtpCode("09120000004", "24680");
  await page.getByLabel("کد تأیید").fill("24680");
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(page).toHaveURL(/\/assessor$/);
});

test("register a new account with OTP", async ({ page }) => {
  const mobile = `0919${String(Date.now()).slice(-7)}`;
  await page.goto("/auth/register");
  await page.getByLabel(/^نام\s*\*?$/).fill("نگار");
  await page.getByLabel("نام خانوادگی").fill("محمدی");
  await page.getByLabel("شماره موبایل").fill(mobile);
  await page.getByRole("button", { name: "ارسال کد تأیید" }).click();
  await plantOtpCode(mobile, "13579");
  await page.getByLabel("کد تأیید").fill("13579");
  await page.getByLabel(/^رمز عبور\s*\*?$/).fill("Test12345");
  await page.getByLabel("تکرار رمز عبور").fill("Test12345");
  await page.getByRole("button", { name: "ثبت‌نام" }).click();
  await expect(page).toHaveURL(/\/viewer$/);
  await expect(page.getByTestId("current-user")).toHaveText("نگار محمدی");
});

for (const [role, path] of [
  ["assessor", "/assessor"],
  ["viewer", "/viewer"],
] as const) {
  test(`${role} lands on their panel and cannot open the admin panel`, async ({ page }) => {
    await loginAs(page, role);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
  });
}

test("viewer API is read-only even for write verbs", async ({ page }) => {
  await loginAs(page, "viewer");
  const res = await page.request.post("/api/viewer/anything", { data: {} });
  expect(res.status()).toBe(403);
});

test("logout clears the session", async ({ page }) => {
  await loginAs(page, "viewer");
  await page.getByRole("button", { name: "خروج" }).click();
  await expect(page).toHaveURL(/\/auth\/login/);
  await page.goto("/viewer");
  await expect(page).toHaveURL(/\/auth\/login/);
});
