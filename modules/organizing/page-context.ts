import "server-only";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/access";
import type { CurrentUser } from "@/lib/auth/session";

/** Access check of every «ساماندهی و پایش» page (D-1009). */
export const organizingPage = () => requirePage({ permission: "admin.organizing" });

/** Access check + one record of a service (404 when missing). */
export async function organizingItemPage<T>(
  get: (user: CurrentUser, id: string) => Promise<T | null>,
  id: string,
) {
  const user = await organizingPage();
  const item = await get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}
