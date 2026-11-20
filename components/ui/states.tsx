import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EmptyIcon, SpinnerIcon, WarningIcon } from "./icons";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
      <EmptyIcon className="size-8 opacity-60" aria-hidden />
      <p className="font-medium text-foreground">{title}</p>
      {description && <p className="text-sm">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = "خطا در دریافت اطلاعات",
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-lg border border-danger/30 bg-danger/5 px-4 py-8 text-center"
    >
      <WarningIcon className="size-8 text-danger" aria-hidden />
      <p className="font-medium">{title}</p>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

export function Spinner({ className, label = "در حال بارگذاری…" }: { className?: string; label?: string }) {
  return (
    <span
      role="status"
      className={cn("inline-flex items-center gap-2 text-sm text-muted-foreground", className)}
    >
      <SpinnerIcon className="size-4 animate-spin" aria-hidden />
      {label}
    </span>
  );
}
