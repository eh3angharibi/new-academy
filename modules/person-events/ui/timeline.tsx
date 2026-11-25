import { Badge } from "@/components/ui/layout";
import { formatDateFa, isoDate, todayDate } from "@/lib/date-fa";
import type { PersonEventDto } from "../kinds";

/** A person’s report-card timeline, newest first (D-812). */
export function Timeline({ events }: { events: PersonEventDto[] }) {
  if (!events.length) return <p className="text-sm text-muted-foreground">هنوز رویدادی ثبت نشده است.</p>;
  const today = isoDate(todayDate())!;
  return (
    <ol className="relative flex flex-col gap-4 border-s border-border ps-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span
            aria-hidden
            className="absolute -start-[1.6rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-surface"
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">{formatDateFa(e.occurredAt)}</span>
            {e.occurredAt > today && <Badge>آینده</Badge>}
            <Badge tone={e.tone}>{e.kindLabel}</Badge>
            {e.confidential && <Badge>محرمانه</Badge>}
          </div>
          <p className="mt-1 text-sm">{e.title}</p>
          {e.detail && <p className="text-xs text-muted-foreground">{e.detail}</p>}
          {e.actor && <p className="text-xs text-muted-foreground">ثبت: {e.actor}</p>}
        </li>
      ))}
    </ol>
  );
}
