import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers";

test("super admin defines person-vocabulary values: hub → list → create → duplicate → edit → delete", async ({
  page,
}) => {
  await loginAs(page, "super_admin");
  await page.goto("/admin/person-vocabulary");
  await expect(page.getByRole("heading", { name: "واژگان فرد و استخدام" })).toBeVisible();
  await page.getByRole("link", { name: /وضعیت‌های تأهل/ }).click();
  await expect(page.getByRole("heading", { name: "وضعیت‌های تأهل" })).toBeVisible();
  // Seeded baseline values.
  await expect(page.getByRole("cell", { name: "متأهل", exact: true })).toBeVisible();

  const name = `مطلقه ${Date.now() % 100000}`;
  await page.getByRole("link", { name: "وضعیت تأهل جدید" }).click();
  await page.getByLabel("نام وضعیت تأهل").fill(name);
  await page.getByLabel("ترتیب نمایش").fill("۳۰");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page).toHaveURL(/\/admin\/person-vocabulary\/marital-statuses$/);
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();

  // Duplicate (with an Arabic «ي» variant of the same text would also clash) → error on the field.
  await page.getByRole("link", { name: "وضعیت تأهل جدید" }).click();
  await page.getByLabel("نام وضعیت تأهل").fill(` ${name} `);
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("این مقدار تکراری است")).toBeVisible();

  await page.goto("/admin/person-vocabulary/marital-statuses");
  await page.getByRole("link", { name: `ویرایش وضعیت تأهل «${name}»` }).click();
  await page.getByLabel("وضعیت تأهل فعال باشد").uncheck();
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("غیرفعال")).toBeVisible();

  await page.getByRole("button", { name: "حذف" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "حذف" }).click();
  await expect(page).toHaveURL(/\/admin\/person-vocabulary\/marital-statuses$/);
  await expect(page.getByRole("cell", { name, exact: true })).toHaveCount(0);
});

test("unknown vocabulary kind is a 404 and non-super admins are blocked", async ({ page }) => {
  await loginAs(page, "super_admin");
  const res = await page.goto("/admin/person-vocabulary/ghosts");
  expect(res?.status()).toBe(404);

  await page.context().clearCookies();
  await loginAs(page, "holding_admin");
  await page.goto("/admin/person-vocabulary/genders");
  await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
});
