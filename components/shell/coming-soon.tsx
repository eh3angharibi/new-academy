import "server-only";
import { PageHeader } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { requirePage, type AccessRule } from "@/lib/access";

/** Placeholder for a menu page whose phase has not shipped yet. Still enforces access. */
export async function ComingSoonPage({ title, rule }: { title: string; rule: AccessRule }) {
  await requirePage(rule);
  return (
    <>
      <PageHeader title={title} />
      <div className="rounded-xl border border-border bg-surface">
        <EmptyState
          title="این بخش به‌زودی راه‌اندازی می‌شود"
          description="در فازهای بعدی توسعه اضافه خواهد شد."
        />
      </div>
    </>
  );
}
