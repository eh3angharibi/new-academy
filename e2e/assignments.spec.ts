import { expect, test } from "@playwright/test";
import { choose, loginAs } from "./helpers";

test.setTimeout(120_000);

test("seat a person on a post: unit → post → seat card → save → popup → person history", async ({ page }) => {
  const stamp = String(Date.now()).slice(-5);
  const company = `شرکت انتصاب ${stamp}`;
  const title = `مدیر انتصاب ${stamp}`;
  const lastName = `انتصابی ${stamp}`;

  await loginAs(page, "super_admin");
  // Setup through the API (same session): a company, a target post and a person.
  const api = page.request;
  const families = (await (await api.get("/api/admin/job-families")).json()).items as {
    id: string;
    name: string;
  }[];
  const familyId = families.find((f) => f.name === "مالی")!.id;
  const titleRes = await api.post("/api/admin/job-titles", {
    data: { name: title, familyId, level: 2, requirements: "کارشناسی حسابداری" },
  });
  const unitRes = await api.post("/api/admin/org-units", { data: { kind: "company", name: company } });
  const unitId = (await unitRes.json()).item.id;
  await api.post("/api/admin/work-posts", {
    data: { orgUnitId: unitId, jobTitleId: (await titleRes.json()).item.id, capacity: 1, isTarget: true },
  });
  const personRes = await api.post("/api/admin/hr/people", { data: { firstName: "سارا", lastName } });
  const personId = (await personRes.json()).item.id;

  await page.goto(`/admin/hr/assignments/new?personId=${personId}`);
  await expect(page.getByRole("heading", { name: "انتصاب جدید" })).toBeVisible();
  await expect(page.getByRole("button", { name: "فرد", exact: true })).toContainText(lastName);

  await choose(page, "واحد سازمانی", company);
  await choose(page, "پست (صندلی)", new RegExp(title));
  // The seat describes itself: level, requirements and the centre-approval rule.
  await expect(page.getByText("کارشناسی حسابداری")).toBeVisible();
  await expect(page.getByText("سمت هدف — نیازمند تأیید مرکز")).toBeVisible();
  await page.getByLabel("انتصاب به تأیید مرکز رسیده است").check();
  const from = page.getByRole("textbox", { name: "تاریخ شروع" });
  await from.fill("1404/01/01");
  await from.press("Enter");
  await page.getByRole("button", { name: "ذخیره" }).click();

  await expect(page).toHaveURL(/\/admin\/hr\/assignments$/, { timeout: 30_000 });
  await page.getByRole("button", { name: `سارا ${lastName}`, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(title).first()).toBeVisible();
  await expect(dialog.getByText("بله — تأییدشده")).toBeVisible();
  await dialog.getByRole("link", { name: "پروفایل فرد" }).click();
  await expect(page).toHaveURL(/\/admin\/hr\/people\/[0-9a-f-]+$/, { timeout: 30_000 });

  await expect(page.getByRole("heading", { name: `سارا ${lastName}` })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("سوابق شغلی (اتصال به صندلی‌ها)")).toBeVisible();
  await expect(page.getByRole("cell", { name: title, exact: true })).toBeVisible();

  // The seat is now full.
  const other = await api.post("/api/admin/hr/people", { data: { firstName: "رضا", lastName } });
  const full = await api.post("/api/admin/hr/assignments", {
    data: {
      personId: (await other.json()).item.id,
      workPostId: (await (await api.get(`/api/admin/hr/assignments/posts?orgUnitId=${unitId}`)).json())
        .items[0].id,
      effectiveFrom: "2026-01-01",
    },
  });
  expect(full.status()).toBe(409);
});

test("viewer cannot open assignments", async ({ page }) => {
  await loginAs(page, "viewer");
  await page.goto("/admin/hr/assignments");
  await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
});
