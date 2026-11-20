import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { BrandIcon } from "./icons";

/** The product icon (rounded brand square). Same mark everywhere: header, home, login. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm",
        className,
      )}
    >
      <BrandIcon className="size-[60%]" />
    </span>
  );
}

/** Icon + full product name. */
export function BrandLockup({ className, nameClassName }: { className?: string; nameClassName?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <BrandMark />
      <span className={cn("font-bold leading-tight", nameClassName)}>{APP_NAME}</span>
    </span>
  );
}
