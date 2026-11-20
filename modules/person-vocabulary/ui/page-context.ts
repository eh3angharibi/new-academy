import "server-only";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/access";
import type { SelectOption } from "@/components/ui/select";
import { vocabularyKindByPath, vocabularyParentKind, type PersonVocabularyKind } from "../kinds";
import { personVocabularyService, vocabularyOptions } from "../service";

/** Access check + kind from the URL segment (404 for an unknown kind). */
export async function vocabularyPage(path: string) {
  const user = await requirePage({ permission: "admin.person_vocabulary" });
  const kind = vocabularyKindByPath(path);
  if (!kind) notFound();
  return { user, kind };
}

/** As `vocabularyPage`, plus the item (404 when missing or of another kind). */
export async function vocabularyItemPage(path: string, id: string) {
  const ctx = await vocabularyPage(path);
  const item = await personVocabularyService.get(ctx.user, id).catch(() => null);
  if (!item || item.kind !== ctx.kind.key) notFound();
  return { ...ctx, item };
}

/** Options for the parent select of a hierarchical kind (empty for flat kinds). */
export async function parentSelectOptions(
  kind: PersonVocabularyKind,
  currentParentId?: string | null,
): Promise<SelectOption[]> {
  const parent = vocabularyParentKind(kind);
  if (!parent) return [];
  const options = await vocabularyOptions(parent.key, [currentParentId]);
  return options.map((o) => ({ value: o.value, label: o.isActive ? o.label : `${o.label} (غیرفعال)` }));
}
