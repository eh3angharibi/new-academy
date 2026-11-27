import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** The card surface; use it directly when the card itself is a link (with `linkCardClass`). */
export const cardClass = "rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5";

/** One hover/focus look for every card that is a link (panels, module tiles, KPI tiles). */
export const linkCardClass =
  "transition hover:border-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn(cardClass, className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("mb-3 text-base font-bold", className)} {...props} />;
}

const badgeTones = {
  neutral: "bg-surface-muted text-muted-foreground",
  primary: "bg-primary/10 text-secondary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  info: "bg-info/10 text-info",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        badgeTones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Label/value list for detail («نمایش») pages. */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-0.5 border-b border-border/60 pb-2">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="text-sm">{it.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** «فعال» / «غیرفعال» badge for definition records. */
export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge tone={active ? "success" : "danger"}>{active ? "فعال" : "غیرفعال"}</Badge>;
}
