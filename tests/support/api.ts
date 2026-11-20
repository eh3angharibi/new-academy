import bcrypt from "bcryptjs";
import { AUTH_COOKIE, signToken } from "@/lib/auth/token";
import { db } from "@/lib/db";
import { resetRateLimits } from "@/lib/rate-limit";
import { seedSystemRoles } from "../../scripts/seed-data/roles";
import { resetDb } from "./db";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- route contexts differ per handler
type Handler = (req: Request, ctx: any) => Promise<Response>;

/** Calls a route handler directly with an optional JSON body, session cookie and params. */
export async function call(
  handler: Handler,
  opts: {
    method?: string;
    url?: string;
    body?: unknown;
    cookie?: string;
    params?: Record<string, string>;
  } = {},
) {
  const headers = new Headers({ "content-type": "application/json", "x-forwarded-for": "10.0.0.1" });
  if (opts.cookie) headers.set("cookie", opts.cookie);
  const req = new Request(opts.url ?? "http://test.local/api", {
    method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await handler(req, { params: Promise.resolve(opts.params ?? {}) });
  const json = (await res.json().catch(() => ({}))) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  return { status: res.status, json, headers: res.headers };
}

export const TEST_PASSWORD = "Passw0rd123";

let counter = 0;

/** Creates a user with the given role and returns it with a valid session cookie. */
export async function createUser(roleSlug: string, extra: { mobile?: string; isActive?: boolean } = {}) {
  counter += 1;
  const user = await db.user.create({
    data: {
      firstName: "کاربر",
      lastName: `آزمایشی ${counter}`,
      mobile: extra.mobile ?? `0935${String(1_000_000 + counter).slice(-7)}`,
      roleSlug,
      isActive: extra.isActive ?? true,
      passwordHash: await bcrypt.hash(TEST_PASSWORD, 4),
    },
  });
  const token = await signToken({ sub: user.id, role: roleSlug, ver: user.tokenVersion });
  return { user, cookie: `${AUTH_COOKIE}=${token}` };
}

/** Fresh database with the system roles. */
export async function freshDb() {
  await resetDb();
  resetRateLimits();
  await seedSystemRoles(db);
}

export function cookieFrom(headers: Headers): string | undefined {
  const raw = headers.get("set-cookie");
  const m = raw ? new RegExp(`${AUTH_COOKIE}=([^;]*)`).exec(raw) : null;
  return m && m[1] ? `${AUTH_COOKIE}=${m[1]}` : undefined;
}
