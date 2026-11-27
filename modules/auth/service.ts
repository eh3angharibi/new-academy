import "server-only";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { conflict, forbidden, notFound, unauthorized } from "@/lib/errors";
import { ALL_PERMISSION_KEYS, PANELS, panelsFor } from "@/lib/permissions";
import { autoLinkPerson } from "@/modules/person-accounts/service";
import { consumeOtp, issueOtp } from "./otp";
import { OTP_KIND, type OtpKindName } from "./schema";

export const SELF_REGISTER_ROLE = "viewer";

type UserWithRole = NonNullable<Awaited<ReturnType<typeof findUserByMobile>>>;

function findUserByMobile(mobile: string) {
  return db.user.findUnique({ where: { mobile }, include: { role: true } });
}

function assertActive(user: UserWithRole) {
  if (!user.isActive || !user.role.isActive) throw forbidden("حساب کاربری شما غیرفعال است");
}

/** Where to go after login: a safe local `next`, the only panel, or the panel chooser. */
export function landingFor(user: UserWithRole, next?: string): string {
  const perms = new Set<string>(user.role.isSuper ? ALL_PERMISSION_KEYS : user.role.permissionKeys);
  const panels = panelsFor(perms);
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/auth")) {
    const panel = PANELS.find((p) => next === p.href || next.startsWith(`${p.href}/`));
    if (!panel || panels.includes(panel.key)) return next;
  }
  if (panels.length === 1) return PANELS.find((p) => p.key === panels[0])!.href;
  return "/";
}

export async function loginWithPassword(mobile: string, password: string) {
  const user = await findUserByMobile(mobile);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw unauthorized("شماره موبایل یا رمز عبور اشتباه است");
  }
  assertActive(user);
  await autoLinkPerson(user);
  return user;
}

export async function requestOtp(mobile: string, kind: OtpKindName) {
  const user = await findUserByMobile(mobile);
  if (kind === "register") {
    if (user) throw conflict("این شماره موبایل قبلاً ثبت‌نام کرده است؛ وارد شوید", { mobile: "تکراری" });
  } else {
    if (!user) throw notFound("کاربری با این شماره موبایل یافت نشد");
    assertActive(user);
  }
  return issueOtp(mobile, OTP_KIND[kind]);
}

export async function loginWithOtp(mobile: string, code: string) {
  const user = await findUserByMobile(mobile);
  if (!user) throw notFound("کاربری با این شماره موبایل یافت نشد");
  assertActive(user);
  await consumeOtp(mobile, OTP_KIND.login, code);
  await autoLinkPerson(user);
  return user;
}

export async function register(input: {
  firstName: string;
  lastName: string;
  mobile: string;
  code: string;
  password: string;
}) {
  if (await findUserByMobile(input.mobile)) {
    throw conflict("این شماره موبایل قبلاً ثبت‌نام کرده است", { mobile: "تکراری" });
  }
  await consumeOtp(input.mobile, OTP_KIND.register, input.code);
  const user = await db.user.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      mobile: input.mobile,
      passwordHash: await hashPassword(input.password),
      roleSlug: SELF_REGISTER_ROLE,
    },
    include: { role: true },
  });
  // The mobile was just verified by OTP (D-1703).
  await autoLinkPerson(user);
  return user;
}

export async function resetPassword(input: { mobile: string; code: string; password: string }) {
  const user = await findUserByMobile(input.mobile);
  if (!user) throw notFound("کاربری با این شماره موبایل یافت نشد");
  assertActive(user);
  await consumeOtp(input.mobile, OTP_KIND.reset, input.code);
  return db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(input.password), tokenVersion: { increment: 1 } },
    include: { role: true },
  });
}
