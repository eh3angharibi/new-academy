import { DeleteButton } from "@/components/resource/row-actions";
import { searchKey } from "@/lib/normalize";
import { TAG_SOURCE_LABELS, type TagSource } from "../access";
import { personTagsApi } from "../schema";
import { personTags } from "../service";
import { RecordTagsForm } from "./record-form";
import { TagChip } from "./tag-chip";

export async function PersonTags({ personId, sources }: { personId: string; sources: TagSource[] }) {
  const { observed, active } = await personTags(personId);
  const registeredByTag = new Map(observed.map((tag) => [tag.id, tag.assignments]));
  const available = active.filter(
    (tag) => !sources.every((source) => registeredByTag.get(tag.id)?.some((row) => row.source === source)),
  );
  const groups = new Map<string, { title: string | null; tags: typeof observed }>();
  for (const tag of observed) {
    const key = searchKey(tag.category);
    const group = groups.get(key) ?? { title: tag.category, tags: [] };
    group.tags.push(tag);
    groups.set(key, group);
  }
  const categorized = [...groups.values()].sort(
    (a, b) => Number(!a.title) - Number(!b.title) || (a.title ?? "").localeCompare(b.title ?? "", "fa"),
  );
  const removable = observed.flatMap((tag) =>
    tag.assignments.filter((row) => sources.includes(row.source)).map((row) => ({ ...row, name: tag.name })),
  );
  return (
    <div className="space-y-4">
      {observed.length ? (
        <div className="space-y-3">
          {categorized.map(({ title, tags }) => (
            <section key={title ?? ""} className="space-y-1.5">
              {(title || groups.size > 1) && (
                <h3 className="text-xs font-medium text-muted-foreground">{title ?? "بدون دسته"}</h3>
              )}
              <ul className="flex flex-wrap items-center gap-2" aria-label={title ?? "برچسب‌های بدون دسته"}>
                {tags.map((tag) => (
                  <li key={tag.id} className="min-w-0 max-w-full">
                    <TagChip name={tag.name} color={tag.color} inactive={!tag.isActive} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">هنوز برچسب رفتاری برای این فرد ثبت نشده است.</p>
      )}
      {removable.length > 0 && (
        <details className="no-print text-xs text-muted-foreground">
          <summary className="w-fit cursor-pointer font-medium hover:text-foreground">حذف برچسب</summary>
          <ul className="mt-2 max-w-sm">
            {removable.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2">
                <span>
                  {row.name}
                  {sources.length > 1 && ` · ${TAG_SOURCE_LABELS[row.source]}`}
                </span>
                <DeleteButton
                  url={`${personTagsApi(personId)}/${row.id}`}
                  what={`ثبت «${row.name}» در ${TAG_SOURCE_LABELS[row.source]}`}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
      {available.length ? (
        <div className="no-print">
          <RecordTagsForm
            key={observed.flatMap((tag) => tag.assignments.map(({ id }) => id)).join(",")}
            personId={personId}
            tags={available}
            sources={sources}
          />
        </div>
      ) : (
        <p className="no-print text-sm text-muted-foreground">
          {active.length
            ? "همهٔ برچسب‌های فعال برای واحدهای در دسترس ثبت شده‌اند."
            : "برچسب فعالی برای ثبت وجود ندارد."}
        </p>
      )}
    </div>
  );
}
