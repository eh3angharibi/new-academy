import { expect, test, type Page } from "@playwright/test";
import { loginAs } from "./helpers";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const PDF = Buffer.from("%PDF-1.4\n%e2e\n");

/** Opens a searchable select by its label and picks an option. */
async function choose(page: Page, label: string, option: string) {
  // Retried: on a freshly compiled dev page the first click can land before hydration.
  await expect(async () => {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("listbox")).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await page.getByLabel("جست‌وجو در گزینه‌ها").fill(option);
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.setTimeout(90_000);

test("super admin defines a person: list → new (validation, uploads, province → county) → show → edit → delete", async ({
  page,
}) => {
  const stamp = String(Date.now()).slice(-6);
  const lastName = `آزمون ${stamp}`;
  const fullName = `کیان ${lastName}`;

  await loginAs(page, "super_admin");
  await page.goto("/admin/hr/people");
  await expect(page.getByRole("heading", { name: "افراد" })).toBeVisible();
  await page.getByRole("link", { name: "فرد جدید" }).click();
  await expect(page.getByRole("heading", { name: "فرد جدید" })).toBeVisible();

  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("این فیلد الزامی است").first()).toBeVisible();

  await page.getByRole("textbox", { name: "نام", exact: true }).fill("کیان");
  await page.getByLabel("نام خانوادگی").fill(lastName);
  await page.getByLabel("کد ملی").fill(`۹۸۷۶${stamp}`);
  await page.getByLabel("شماره موبایل (اختیاری)").fill("09121112233");
  await page.getByLabel("سن").fill("۳۲");
  await page.getByLabel("سابقه (متن)").fill("پنج سال کارشناس منابع انسانی");

  await page
    .getByLabel("عکس پروفایل")
    .setInputFiles({ name: "kian.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("kian.png")).toBeVisible();
  // A PNG renamed to .pdf is refused before it is sent.
  await page
    .getByLabel("رزومه")
    .setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: PNG });
  await expect(page.getByText(/نوع فایل مجاز نیست/)).toBeVisible();
  await page
    .getByLabel("رزومه")
    .setInputFiles({ name: "kian-cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.getByText("kian-cv.pdf")).toBeVisible();

  await choose(page, "جنسیت", "مرد");
  await expect(page.getByRole("button", { name: "شهرستان", exact: true })).toBeDisabled();
  await choose(page, "استان", "تهران");
  await choose(page, "شهرستان", "ری");
  await page.getByRole("button", { name: "ذخیره" }).click();

  // First visit compiles the show page in dev.
  await expect(page).toHaveURL(/\/admin\/hr\/people\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: fullName })).toBeVisible();
  await expect(page.getByRole("img", { name: `عکس ${fullName}` })).toBeVisible();
  await expect(page.getByText("ری", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /kian-cv\.pdf/ })).toBeVisible();

  await page.getByRole("link", { name: "فهرست افراد" }).click();
  await expect(page.getByRole("cell", { name: fullName, exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "ردیف" })).toBeVisible();

  await page.getByRole("link", { name: `ویرایش «${fullName}»` }).click();
  await choose(page, "وضعیت اشتغال (کلی)", "بازنشسته");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: fullName, exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("بازنشسته")).toBeVisible();

  await page.getByRole("button", { name: "حذف" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "حذف" }).click();
  await expect(page).toHaveURL(/\/admin\/hr\/people$/);
  await expect(page.getByRole("cell", { name: fullName, exact: true })).toHaveCount(0);
});

test("viewer cannot open the people section", async ({ page }) => {
  await loginAs(page, "viewer");
  await page.goto("/admin/hr/people");
  await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
});
