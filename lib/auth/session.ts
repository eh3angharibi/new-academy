import "server-only";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { cache } from "react";
import { db } from "@/lib/db";
import { ALL_PERMISSION_KEYS, panelsFor, type Panel } from "@/lib/permissions";
import { AUTH_COOKIE, authCookieOptions, signToken, verifyToken } from "./token";

export type CurrentUser = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  mobile: string;
  role: { slug: string; name: string; isSuper: boolean };
  permissions: ReadonlySet<string>;
  panels: Panel[];
};

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string | null | undefined) =>
  hash ? bcrypt.compare(plain, hash) : Promise.resolve(false);

/**
 * Loads the user for a token from the DATABASE (role and isActive may have changed since
 * the JWT was issued). Returns null for missing/invalid/revoked sessions.
 */
export async function loadUserFromToken(token: string | undefined): Promise<CurrentUser | null> {
  const claims = await verifyToken(token);
  if (!claims) return null;
  const user = await db.user.findUnique({ where: { id: claims.sub }, include: { role: true } });
  if (!user || !user.isActive || user.tokenVersion !== claims.ver) return null;
  if (!user.role.isActive) return null;
  const permissions = new Set<string>(user.role.isSuper ? ALL_PERMISSION_KEYS : user.role.permissionKeys);
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    mobile: user.mobile,
    role: { slug: user.role.slug, name: user.role.name, isSuper: user.role.isSuper },
    permissions,
    panels: panelsFor(permissions),
  };
}

/** Current user for this request (memoized per request). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  return loadUserFromToken(store.get(AUTH_COOKIE)?.value);
});

/** Attaches a fresh session cookie for `user` to a response and records the login time. */
export async function attachSession(
  res: NextResponse,
  user: { id: string; roleSlug: string; tokenVersion: number },
): Promise<NextResponse> {
  const token = await signToken({ sub: user.id, role: user.roleSlug, ver: user.tokenVersion });
  res.cookies.set(AUTH_COOKIE, token, authCookieOptions());
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return res;
}

export function clearSession(res: NextResponse): NextResponse {
  res.cookies.set(AUTH_COOKIE, "", { ...authCookieOptions(), maxAge: 0 });
  return res;
}
