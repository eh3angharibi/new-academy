import { expect, test } from "@playwright/test";
import { choose, loginAs } from "./helpers";

test("behavior tags are shared by the report card, person profile and unit workspace", async ({ page }) => {
  await loginAs(page, "super_admin");
  const person = { firstName: "کیان", lastName: "آزمون برچسب رفتاری" };
  const created = await page.request.post("/api/admin/hr/people", { data: person });
  expect(created.ok()).toBe(true);
  const { item } = await created.json();

  await page.goto("/admin/tags");
  await page.getByRole("link", { name: "برچسب رفتاری جدید" }).click();
  await page.getByRole("textbox", { name: "نام برچسب" }).fill("پیگیر");
  await page.getByRole("textbox", { name: "دسته‌بندی" }).fill("مهارت‌های ارتباطی");
  await page.getByRole("textbox", { name: "کد رنگ" }).fill("#2458ab");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("cell", { name: "پیگیر", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "مهارت‌های ارتباطی", exact: true })).toBeVisible();

  const group = page.getByRole("list", { name: "مهارت‌های ارتباطی", exact: true });
  const chip = group.getByText("پیگیر", { exact: true });

  await page.goto(`/admin/assessment-results/${item.id}`);
  await choose(page, "برچسب‌های قابل ثبت", "پیگیر");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "ثبت برچسب" }).click();
  await expect(chip).toBeVisible();
  await expect(chip).toHaveCSS("background-color", "rgb(36, 88, 171)");
  await expect(page.getByText(/^سنجش و ارزیابی ·/)).toHaveCount(0);

  await page.getByRole("link", { name: "پروفایل فرد", exact: true }).click();
  await expect(chip).toBeVisible();

  await page.goto("/admin/tags");
  await choose(page, "فرد", /کیان آزمون برچسب رفتاری/);
  await page.getByRole("button", { name: "برچسب‌های فرد" }).click();
  await choose(page, "واحد ثبت‌کننده", "آموزش و توسعه");
  await choose(page, "برچسب‌های قابل ثبت", "پیگیر");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "ثبت برچسب" }).click();
  await expect(page.getByRole("button", { name: "ثبت برچسب" })).toBeEnabled();
  await expect(chip).toHaveCount(1);

  await page.getByText("حذف برچسب", { exact: true }).click();
  await page.getByRole("button", { name: "حذف ثبت «پیگیر» در آموزش و توسعه" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "حذف", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "حذف ثبت «پیگیر» در آموزش و توسعه", includeHidden: true }),
  ).toHaveCount(0);
  await expect(chip).toBeVisible();

  await page.goto("/admin/tags");
  await page.getByRole("link", { name: "ویرایش برچسب «پیگیر»" }).click();
  await page.getByRole("checkbox", { name: "برچسب فعال باشد" }).uncheck();
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("cell", { name: "غیرفعال", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(`/admin/hr/people/${item.id}`);
  const label = group.getByTitle("برچسب غیرفعال");
  await expect(label).toBeVisible();
  const box = await label.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(393);
  await expect(page.getByRole("button", { name: "ثبت برچسب" })).toHaveCount(0);
});
