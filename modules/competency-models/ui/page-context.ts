import "server-only";
import { notFound } from "next/navigation";
import type { SelectOption } from "@/components/ui/select";
import { db } from "@/lib/db";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { entryPathOptions } from "@/modules/entry-paths/service";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { defaultScale } from "@/modules/rating-scales/service";
import type { CompetencyModelDto, CompetencyPick } from "../schema";
import { competencyModelService } from "../service";

/** Access check + the model (404 when missing). */
export async function modelItemPage(id: string) {
  const user = await competenciesPage();
  const item = await competencyModelService.get(user, id).catch(() => null);
  if (!item) notFound();
  return { user, item };
}

/** Active competencies (plus the model's current ones) with their scale levels for hints. */
export async function competencyPicks(keepIds: string[]): Promise<CompetencyPick[]> {
  const [rows, fallback] = await Promise.all([
    db.competency.findMany({
      where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
      include: { scale: { include: { levels: true } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    defaultScale(),
  ]);
  return rows.map((c) => ({
    value: c.id,
    label: c.isActive ? c.name : `${c.name} (غیرفعال)`,
    category: c.category as CompetencyPick["category"],
    scoring: c.scoring as CompetencyPick["scoring"],
    levels: (c.scale ?? fallback)?.levels.map((l) => ({ title: l.title, minScore: l.minScore })) ?? [],
  }));
}

/** Everything the model form needs: families, assessment entry paths and competencies. */
export async function modelFormOptions(m?: CompetencyModelDto) {
  const [families, paths, picks] = await Promise.all([
    jobFamilyOptions(m?.family?.id),
    entryPathOptions([m?.entryPath?.id], "assessment"),
    competencyPicks(m?.items.map((i) => i.competencyId) ?? []),
  ]);
  const entryPaths: SelectOption[] = paths.map((p) => ({ value: p.value, label: p.label }));
  return { families, entryPaths, picks };
}
