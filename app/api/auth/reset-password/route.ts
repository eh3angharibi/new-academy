import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { handle, parseBody } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/modules/auth/schema";
import { landingFor, resetPassword } from "@/modules/auth/service";

export const POST = handle(async (req: Request) => {
  const data = await parseBody(req, resetPasswordSchema);
  rateLimit(`reset:${clientIp(req)}:${data.mobile}`, 10, 10 * 60_000);
  const user = await resetPassword(data);
  const res = NextResponse.json({ message: "رمز عبور با موفقیت تغییر کرد", redirectTo: landingFor(user) });
  return attachSession(res, user);
});
