import { formatDateTimeFa } from "@/lib/date-fa";
import { cn } from "@/lib/utils";
import type { MessagePostDto } from "../schema";

/** The posts of a thread, oldest first; the centre's posts are set apart. */
export function Thread({ items }: { items: MessagePostDto[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {items.map((p) => (
        <li
          key={p.id}
          className={cn(
            "flex flex-col gap-1 rounded-lg border p-3",
            p.fromStaff ? "border-primary/30 bg-primary/5 sm:ms-8" : "border-border bg-surface sm:me-8",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{p.author}</span>
            <time dateTime={p.createdAt}>{formatDateTimeFa(p.createdAt)}</time>
          </div>
          <p className="whitespace-pre-line text-sm">{p.body}</p>
        </li>
      ))}
    </ol>
  );
}
