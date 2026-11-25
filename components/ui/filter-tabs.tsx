import Link from "next/link";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";

export type FilterTab = { href: string; label: string; count?: number; active: boolean };

/** Pill links that filter a list page through the URL («جاری (۱۲)», «آینده (۳)», …). */
export function FilterTabs({ label, tabs }: { label: string; tabs: FilterTab[] }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-1.5">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "rounded-full border border-border px-3 py-1 text-sm transition-colors",
            t.active ? "border-primary bg-primary/10 font-medium text-primary" : "hover:bg-surface-muted",
          )}
        >
          {t.label}
          {t.count !== undefined && ` (${toPersianDigits(t.count)})`}
        </Link>
      ))}
    </nav>
  );
}
