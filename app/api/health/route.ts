import { db } from "@/lib/db";
import { handle, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Liveness + DB connectivity probe for deployment health checks. */
export const GET = handle(async () => {
  await db.$queryRaw`SELECT 1`;
  return ok({ status: "ok", time: new Date().toISOString() });
});
