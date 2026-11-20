import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { forbidden, unauthorized } from "@/lib/errors";
import type { Panel, PermissionKey } from "@/lib/permissions";
import { getCurrentUser, loadUserFromToken, type CurrentUser } from "./auth/session";
import { AUTH_COOKIE } from "./auth/token";

export type AccessRule = {
  /** Required permission; omit to only require a signed-in user. */
  permission?: PermissionKey;
  /** Any one of these permissions is enough. */
  anyOf?: PermissionKey[];
  /** Only the super admin (e.g. audit log). */
  superOnly?: boolean;
  /** Requires access to a panel (any permission that opens it). */
  panel?: Panel;
};

export function hasAccess(user: CurrentUser, rule: AccessRule): boolean {
  if (user.role.isSuper) return true;
  if (rule.superOnly) return false;
  if (rule.panel && !user.panels.includes(rule.panel)) return false;
  if (rule.permission && !user.permissions.has(rule.permission)) return false;
  if (rule.anyOf && !rule.anyOf.some((p) => user.permissions.has(p))) return false;
  return true;
}

function tokenFromRequest(req: Request): string | undefined {
  const cookie = req.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === AUTH_COOKIE) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

/** Route handlers: authenticated + authorized user, or throws 401/403 (Persian). */
export async function requireAccess(req: Request, rule: AccessRule = {}): Promise<CurrentUser> {
  const user = await loadUserFromToken(tokenFromRequest(req));
  if (!user) throw unauthorized();
  if (!hasAccess(user, rule)) throw forbidden();
  return user;
}

/** Server Components / pages: redirects to login (401) or the 403 page. */
export async function requirePage(rule: AccessRule = {}): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const path = (await headers()).get("x-pathname") ?? "/";
    redirect(`/auth/login?next=${encodeURIComponent(path)}`);
  }
  if (!hasAccess(user, rule)) redirect("/errors/403");
  return user;
}

export function can(user: CurrentUser, permission: PermissionKey): boolean {
  return hasAccess(user, { permission });
}
