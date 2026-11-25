import "server-only";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/access";
import { ratingScaleService } from "@/modules/rating-scales/service";
import { competencyService } from "../service";

export const competenciesPage = () => requirePage({ permission: "admin.competencies" });

/** Access check + the competency (404 when missing). */
export async function competencyItemPage(id: string) {
  const user = await competenciesPage();
  const item = await competencyService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** Access check + the rating scale (404 when missing). */
export async function ratingScaleItemPage(id: string) {
  const user = await competenciesPage();
  const item = await ratingScaleService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}
