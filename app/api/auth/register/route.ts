import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth/session";
import { handle, parseBody } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/modules/auth/schema";
import { landingFor, register } from "@/modules/auth/service";

export const POST = handle(async (req: Request) => {
  const data = await parseBody(req, registerSchema);
  rateLimit(`register:${clientIp(req)}`, 10, 10 * 60_000);
  const user = await register(data);
  const res = NextResponse.json(
    { message: "ثبت‌نام با موفقیت انجام شد", redirectTo: landingFor(user) },
    { status: 201 },
  );
  return attachSession(res, user);
});
