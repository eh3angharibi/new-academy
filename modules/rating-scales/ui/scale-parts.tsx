import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import type { RatingScaleLevelDto } from "../schema";

/** «۰–۳۹» style band label. */
export const bandText = (l: Pick<RatingScaleLevelDto, "minScore" | "maxScore">) =>
  `${toPersianDigits(l.minScore)}–${toPersianDigits(l.maxScore)}`;

/** Levels as «عنوان (۰–۳۹) · …» for CSV and one-line cells. */
export const levelsText = (levels: RatingScaleLevelDto[]) =>
  levels.map((l) => `${l.title} (${bandText(l)})`).join(" · ");

/** Proportional 0..100 bar of a scale's bands, low → high (right → left in RTL). */
export function ScaleBar({ levels }: { levels: RatingScaleLevelDto[] }) {
  return (
    <div className="flex w-full min-w-48 overflow-hidden rounded-md border border-border text-[11px]">
      {levels.map((l, i) => (
        <div
          key={l.id}
          className="flex flex-col items-center justify-center gap-0.5 border-e border-border px-1 py-1.5 last:border-e-0"
          style={{
            width: `${Math.max(l.maxScore - l.minScore, 6)}%`,
            backgroundColor: `color-mix(in oklab, var(--color-primary) ${10 + (i * 50) / Math.max(levels.length - 1, 1)}%, transparent)`,
          }}
          title={`${l.title}: ${bandText(l)}`}
        >
          <span className="truncate font-medium">{l.title}</span>
          <span className="tabular-nums text-muted-foreground">{bandText(l)}</span>
        </div>
      ))}
    </div>
  );
}

export const defaultBadge = () => <Badge tone="primary">پیش‌فرض</Badge>;
