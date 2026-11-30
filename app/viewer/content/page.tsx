import { Card, PageHeader } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { toPersianDigits } from "@/lib/normalize";
import { CONTENT_SORTS, type ContentSort } from "@/modules/shared-content/kinds";
import { ContentCard, ContentFilters, Pager } from "@/modules/shared-content/ui/my-content";
import { contentViewer, listMyContent } from "@/modules/shared-content/viewer";
import { viewerPage } from "@/modules/viewer/context";

export const metadata = { title: "محتوا و انتشارات" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Published content this account may see now (D-1903): audience from its own linked record. */
export default async function MyContentPage({ searchParams }: PageProps<"/viewer/content">) {
  const { personId } = await viewerPage("viewer.content");
  const sp = await searchParams;
  const sort = (CONTENT_SORTS.find((s) => s.value === one(sp.sort))?.value ?? "newest") as ContentSort;
  const f = { q: one(sp.q).slice(0, 100), kind: one(sp.kind), category: one(sp.category), sort };
  const r = await listMyContent(await contentViewer(personId), { ...f, page: Number(one(sp.page)) || 1 });
  const filtered = !!(f.q || f.kind || f.category);
  return (
    <>
      <PageHeader
        title="محتوا و انتشارات"
        description="نشریه‌ها، مجله‌ها، کتابچه‌ها، مقاله‌ها و گزارش‌هایی که مرکز برای شما منتشر کرده است"
      />
      {!personId && (
        <p className="mb-4 rounded-lg border border-border bg-surface-muted p-3 text-sm leading-7">
          حساب شما هنوز به پرونده‌ی فردی متصل نشده است؛ فعلاً فقط محتوای عمومی نمایش داده می‌شود. محتوایی که
          برای سازمان، گروه شغلی یا هسته‌ی شما منتشر شده پس از اتصال حساب دیده می‌شود.
        </p>
      )}
      {(r.total > 0 || filtered) && <ContentFilters f={f} kinds={r.kinds} categories={r.categories} />}
      {r.items.length === 0 ? (
        <Card>
          <EmptyState
            title={filtered ? "محتوایی با این جست‌وجو پیدا نشد" : "هنوز محتوایی برای شما منتشر نشده است"}
            description={
              filtered ? "عبارت یا فیلترها را تغییر دهید." : "محتوای تازه‌ی مرکز این‌جا نمایش داده می‌شود."
            }
          />
        </Card>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">{toPersianDigits(r.total)} مورد</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {r.items.map((c) => (
              <ContentCard key={c.id} c={c} />
            ))}
          </div>
          <Pager f={f} page={r.page} pages={r.pages} />
        </>
      )}
    </>
  );
}
