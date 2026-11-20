import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { handle, parseBody } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { otpLoginSchema } from "@/modules/auth/schema";
import { landingFor, loginWithOtp } from "@/modules/auth/service";

export const POST = handle(async (req: Request) => {
  const { mobile, code, next } = await parseBody(req, otpLoginSchema);
  rateLimit(`otp-login:${clientIp(req)}:${mobile}`, 10, 5 * 60_000);
  const user = await loginWithOtp(mobile, code);
  const res = NextResponse.json({ message: "خوش آمدید", redirectTo: landingFor(user, next) });
  return attachSession(res, user);
});
