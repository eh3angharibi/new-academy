import "server-only";
import { randomInt, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { AppError, badRequest, tooManyRequests } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { ConsoleSmsSender, getSmsSender } from "@/lib/sms";
import { loginSmsSender } from "@/modules/sms-settings/service";
import { hashOtpCode as hashCode } from "./otp-hash";
import { OTP_KIND } from "./schema";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_PER_MINUTE = 3;
export const OTP_MAX_ATTEMPTS = 5;

/**
 * Creates and sends a 5-digit code. Max 3 requests per minute per phone and kind;
 * expired codes are purged on every request.
 */
export async function issueOtp(phone: string, kind: number): Promise<{ devCode?: string }> {
  const sender = kind === OTP_KIND.login ? await loginSmsSender() : getSmsSender();
  const now = new Date();
  await db.otp.deleteMany({ where: { expiresAt: { lt: now } } });
  const recent = await db.otp.count({
    where: { phone, kind, createdAt: { gte: new Date(now.getTime() - 60_000) } },
  });
  if (recent >= OTP_MAX_PER_MINUTE) {
    throw tooManyRequests("درخواست کد بیش از حد مجاز است؛ یک دقیقه‌ی دیگر دوباره تلاش کنید");
  }
  const code = String(randomInt(10_000, 100_000));
  // Reserve a rate-limit slot. Only accepted messages become usable codes.
  const otp = await db.otp.create({
    data: { phone, kind, codeHash: "", expiresAt: new Date(now.getTime() + OTP_TTL_MS) },
  });
  try {
    await sender.sendPattern(phone, [code]);
  } catch {
    logger.error("otp.sms_failed");
    throw new AppError(502, "ارسال پیامک با خطا مواجه شد؛ لطفاً دوباره تلاش کنید");
  }
  await db.otp.update({ where: { id: otp.id }, data: { codeHash: hashCode(code) } });
  return process.env.NODE_ENV !== "production" && sender instanceof ConsoleSmsSender ? { devCode: code } : {};
}

/** Verifies (and consumes) the latest valid code for phone+kind. */
export async function consumeOtp(phone: string, kind: number, code: string): Promise<void> {
  const otp = await db.otp.findFirst({
    where: { phone, kind, codeHash: { not: "" }, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  const invalid = badRequest("کد تأیید نامعتبر یا منقضی شده است", { code: "کد تأیید نامعتبر است" });
  if (!otp || otp.attempts >= OTP_MAX_ATTEMPTS) throw invalid;
  const a = Buffer.from(otp.codeHash, "hex");
  const b = Buffer.from(hashCode(code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await db.otp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    throw invalid;
  }
  // Leave pending deliveries intact and reject a second concurrent use of the same code.
  const consumed = await db.otp.deleteMany({
    where: { phone, kind, createdAt: { lte: otp.createdAt }, codeHash: { not: "" } },
  });
  if (!consumed.count) throw invalid;
}
