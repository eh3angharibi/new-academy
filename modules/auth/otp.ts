import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { AppError, badRequest, tooManyRequests } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getSmsSender } from "@/lib/sms";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_PER_MINUTE = 3;
export const OTP_MAX_ATTEMPTS = 5;

const hashCode = (code: string) =>
  createHash("sha256")
    .update(`${code}:${process.env.JWT_SECRET ?? ""}`)
    .digest("hex");

/** Whether the request may receive the code in the response (dev/test console driver only). */
export const exposeDevCode = () =>
  process.env.NODE_ENV !== "production" && (process.env.SMS_DRIVER ?? "console") === "console";

/**
 * Creates and sends a 5-digit code. Max 3 requests per minute per phone and kind;
 * expired codes are purged on every request.
 */
export async function issueOtp(phone: string, kind: number): Promise<{ code: string }> {
  const now = new Date();
  await db.otp.deleteMany({ where: { expiresAt: { lt: now } } });
  const recent = await db.otp.count({
    where: { phone, kind, createdAt: { gte: new Date(now.getTime() - 60_000) } },
  });
  if (recent >= OTP_MAX_PER_MINUTE) {
    throw tooManyRequests("درخواست کد بیش از حد مجاز است؛ یک دقیقه‌ی دیگر دوباره تلاش کنید");
  }
  const code = String(randomInt(10_000, 100_000));
  await db.otp.create({
    data: { phone, kind, codeHash: hashCode(code), expiresAt: new Date(now.getTime() + OTP_TTL_MS) },
  });
  try {
    await getSmsSender().sendPattern(phone, [code]);
  } catch (e) {
    logger.error("otp.sms_failed", e);
    throw new AppError(502, "ارسال پیامک با خطا مواجه شد؛ لطفاً دوباره تلاش کنید");
  }
  return { code };
}

/** Verifies (and consumes) the latest valid code for phone+kind. */
export async function consumeOtp(phone: string, kind: number, code: string): Promise<void> {
  const otp = await db.otp.findFirst({
    where: { phone, kind, expiresAt: { gt: new Date() } },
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
  await db.otp.deleteMany({ where: { phone, kind } });
}
