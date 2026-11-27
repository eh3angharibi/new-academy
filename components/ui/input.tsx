import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * The single field style shared by every text-like control. An LTR field (numbers, codes, mobile,
 * email, password) inside the RTL page keeps its digits in order but lines up with the Persian
 * fields on the right edge (D-1502).
 */
export const fieldClass =
  "w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-primary focus:outline-none focus:ring-4 focus:ring-ring disabled:cursor-not-allowed disabled:bg-surface-muted aria-[invalid=true]:border-danger data-[invalid=true]:border-danger [[dir=rtl]_&[dir=ltr]]:text-right";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, "h-control", className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(fieldClass, "py-2 leading-7", className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium text-foreground", className)} {...props} />;
}

export function Checkbox({
  className,
  label,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label?: string }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm", className)}>
      <input
        type="checkbox"
        className="size-4 rounded border-border accent-[var(--brand-primary)]"
        {...props}
      />
      {label}
    </label>
  );
}
