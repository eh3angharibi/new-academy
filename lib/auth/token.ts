/** JWT helpers (jose) — usable from proxy.ts and server code. */
import { jwtVerify, SignJWT } from "jose";

export const AUTH_COOKIE = "gv_auth_token";
export const SESSION_DAYS = 7;

export type TokenClaims = { sub: string; role: string; ver: number };

const secret = () => new TextEncoder().encode(process.env.JWT_SECRET ?? "");

export async function signToken(claims: TokenClaims): Promise<string> {
  return new SignJWT({ role: claims.role, ver: claims.ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifyToken(token: string | undefined | null): Promise<TokenClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string") return null;
    return { sub: payload.sub, role: String(payload.role ?? ""), ver: Number(payload.ver ?? 0) };
  } catch {
    return null;
  }
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://"),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}
