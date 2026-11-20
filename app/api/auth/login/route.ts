import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { handle, parseBody } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/modules/auth/schema";
import { landingFor, loginWithPassword } from "@/modules/auth/service";

export const POST = handle(async (req: Request) => {
  const { mobile, password, next } = await parseBody(req, loginSchema);
  rateLimit(`login:${clientIp(req)}:${mobile}`, 10, 5 * 60_000);
  const user = await loginWithPassword(mobile, password);
  const res = NextResponse.json({ message: "خوش آمدید", redirectTo: landingFor(user, next) });
  return attachSession(res, user);
});
