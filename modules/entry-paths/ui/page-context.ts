import "server-only";
import { notFound } from "next/navigation";
import type { SelectOption } from "@/components/ui/select";
import { requirePage } from "@/lib/access";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { entryPathService } from "../service";

export const entryPathsPage = () => requirePage({ permission: "admin.hr_core" });

/** Access check + the entry path (404 when missing). */
export async function entryPathItemPage(id: string) {
  const user = await entryPathsPage();
  const item = await entryPathService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** Active job families plus the path's current (possibly inactive) targets. */
export async function entryPathFamilyOptions(
  keep: { id: string; name: string }[] = [],
): Promise<SelectOption[]> {
  const options = await jobFamilyOptions();
  const missing = keep.filter((f) => !options.some((o) => o.value === f.id));
  return [...options, ...missing.map((f) => ({ value: f.id, label: `${f.name} (غیرفعال)` }))];
}
