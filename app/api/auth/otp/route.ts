import { handle, ok, parseBody } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { exposeDevCode, OTP_TTL_MS } from "@/modules/auth/otp";
import { otpRequestSchema } from "@/modules/auth/schema";
import { requestOtp } from "@/modules/auth/service";

/** Sends a one-time code for register / reset / login. */
export const POST = handle(async (req: Request) => {
  const { mobile, kind } = await parseBody(req, otpRequestSchema);
  rateLimit(`otp-ip:${clientIp(req)}`, 20, 10 * 60_000);
  const { code } = await requestOtp(mobile, kind);
  return ok({
    message: "کد تأیید به شماره‌ی موبایل شما ارسال شد",
    expiresInSeconds: OTP_TTL_MS / 1000,
    ...(exposeDevCode() ? { devCode: code } : {}),
  });
});
