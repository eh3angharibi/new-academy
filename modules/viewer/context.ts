import "server-only";
import { requireAccess, requirePage } from "@/lib/access";
import type { CurrentUser } from "@/lib/auth/session";
import { notFound } from "@/lib/errors";
import type { PermissionKey } from "@/lib/permissions";
import { ownPersonId } from "@/modules/person-accounts/service";

/** A personal-panel section's permission (viewer.*). */
export type ViewerPermission = Extract<PermissionKey, `viewer.${string}`>;

/**
 * Personal-panel page context (D-1701): the signed-in account with the section's permission and
 * the person record linked to THAT account — never a person id from the URL or the request.
 * `personId` is null when the account is not linked; pages then show the «not linked» state.
 */
export async function viewerPage(
  permission: ViewerPermission,
): Promise<{ user: CurrentUser; personId: string | null }> {
  const user = await requirePage({ permission });
  return { user, personId: await ownPersonId(user.id) };
}

/** Personal-panel API context: 401/403 as usual; 404 when the account has no linked record. */
export async function viewerApi(
  req: Request,
  permission: ViewerPermission,
): Promise<{ user: CurrentUser; personId: string }> {
  const user = await requireAccess(req, { permission });
  const personId = await ownPersonId(user.id);
  if (!personId) throw notFound("حساب شما هنوز به پرونده‌ی فردی متصل نشده است");
  return { user, personId };
}

/** Route `[id]` params: a malformed id is simply «not found». */
export async function idParam(ctx: { params: Promise<{ id: string }> }): Promise<string> {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  return id;
}
