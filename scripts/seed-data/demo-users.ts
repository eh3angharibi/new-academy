/**
 * Demo/test accounts (development + E2E only; never used in production).
 * Passwords are test values for this application.
 */
export const DEMO_PASSWORD = "Demo12345";

export const DEMO_USERS = [
  { mobile: "09120000001", firstName: "مدیر", lastName: "کل", roleSlug: "super_admin" },
  { mobile: "09120000002", firstName: "ادمین", lastName: "هلدینگ", roleSlug: "holding_admin" },
  { mobile: "09120000003", firstName: "ادمین", lastName: "شرکت", roleSlug: "company_admin" },
  { mobile: "09120000004", firstName: "ارزیاب", lastName: "نمونه", roleSlug: "assessor" },
  { mobile: "09120000005", firstName: "مشاهده‌گر", lastName: "نمونه", roleSlug: "viewer" },
] as const;

export type DemoRole = (typeof DEMO_USERS)[number]["roleSlug"];
export const demoUser = (role: DemoRole) => DEMO_USERS.find((u) => u.roleSlug === role)!;
