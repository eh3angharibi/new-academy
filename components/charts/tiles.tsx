import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "@/components/ui/icons";
import { Badge, linkCardClass } from "@/components/ui/layout";
import { formatNumberFa } from "@/lib/date-fa";
import { cn } from "@/lib/utils";
import { MAX_SERIES, type SharePart } from "./share";

export { foldShare, type SharePart } from "./share";

/**
 * Chart-free dashboard pieces (D-1102): rendered on the server as plain HTML/CSS, so they cost no
 * JavaScript. Use them for single numbers, ratios against a target and part-to-whole splits;
 * reach for `ChartFigure` only for trends, distributions and ranked comparisons.
 */

const fa = (n: number | null) => formatNumberFa(n);

export type MeterTone = "success" | "warning" | "danger" | "neutral";
export type MeterValue = { actual: number; target: number | null; percent: number | null; tone: MeterTone };

export type TrackTone = "primary" | "success" | "warning" | "danger";

const TRACK: Record<TrackTone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

function Frame({ href, children }: { href?: string; children: ReactNode }) {
  const cls = "flex h-full flex-col gap-2 rounded-xl border border-border bg-surface p-4";
  return href ? (
    <Link href={href} className={cn(cls, linkCardClass)}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

function Head({ label, icon: Icon, badge }: { label: string; icon?: IconType; badge?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {Icon && (
          <span className="rounded-md bg-primary/10 p-1.5 text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        {label}
      </span>
      {badge}
    </div>
  );
}

/**
 * The one thin progress track, 0..100 (clamped), for every progress/target bar in the app.
 * With `label` it is an accessible progressbar; without, decoration next to a visible number.
 */
export function ProgressTrack({
  percent,
  tone = "primary",
  label,
}: {
  percent: number;
  tone?: TrackTone;
  label?: string;
}) {
  const a11y = label
    ? {
        role: "progressbar",
        "aria-label": label,
        "aria-valuenow": percent,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
      }
    : { "aria-hidden": true };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted" {...a11y}>
      <div
        className={cn("h-full rounded-full", TRACK[tone])}
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  );
}

/** A single headline number, optionally with a share bar (e.g. «۷۸٪ پر»). */
export function StatTile({
  label,
  value,
  hint,
  href,
  icon,
  progress,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  icon?: IconType;
  /** 0..100 — draws a neutral track under the number. */
  progress?: number | null;
}) {
  return (
    <Frame href={href}>
      <Head label={label} icon={icon} />
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      {progress != null && <ProgressTrack percent={progress} />}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Frame>
  );
}

/** Actual against a target, with a pro-rata status colour and a percent badge. */
export function Meter({
  label,
  metric,
  unit = "",
  hint,
  href,
  icon,
  invert,
  noTarget = "بدون هدف",
}: {
  label: string;
  metric: MeterValue;
  unit?: string;
  hint?: ReactNode;
  href?: string;
  icon?: IconType;
  /** Lower is better (spending): over 100٪ is red, otherwise neutral. */
  invert?: boolean;
  /** Shown instead of the track when there is no target. */
  noTarget?: string;
}) {
  const tone: MeterTone = invert ? ((metric.percent ?? 0) > 100 ? "danger" : "neutral") : metric.tone;
  return (
    <Frame href={href}>
      <Head
        label={label}
        icon={icon}
        badge={
          metric.percent !== null && (
            <Badge tone={tone === "neutral" ? "info" : tone}>{fa(metric.percent)}٪</Badge>
          )
        }
      />
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tabular-nums">{fa(metric.actual)}</span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>
      {metric.target !== null ? (
        <>
          <ProgressTrack percent={metric.percent ?? 0} tone={tone === "neutral" ? "primary" : tone} />
          <span className="text-xs text-muted-foreground">
            هدف: {fa(metric.target)} {unit}
          </span>
        </>
      ) : (
        <span className="text-xs text-muted-foreground">{noTarget}</span>
      )}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Frame>
  );
}

/** Categorical series colours in fixed order (never cycled past six — fold the tail into «سایر»). */
export const SERIES_BG = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
] as const;

/**
 * One whole split into ≤6 parts as a single segmented bar with a legend that carries the figures
 * (so identity never depends on colour alone). Parts keep the order given.
 */
export function ShareBar({ parts, empty = "داده‌ای ثبت نشده است." }: { parts: SharePart[]; empty?: string }) {
  const shown = parts.slice(0, MAX_SERIES);
  const total = shown.reduce((a, p) => a + p.value, 0);
  if (!total) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full">
        {shown.map((p, i) =>
          p.value ? (
            <div
              key={p.key}
              className={SERIES_BG[i]}
              style={{ width: `${(p.value / total) * 100}%` }}
              title={`${p.label}: ${fa(p.value)}`}
            />
          ) : null,
        )}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
        {/* Empty parts drop out but the others keep their slot colour (colour follows the entity). */}
        {shown.map((p, i) =>
          p.value ? (
            <li key={p.key} className="inline-flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-sm", SERIES_BG[i])} aria-hidden />
              {p.label}: {fa(Math.round((p.value / total) * 100))}٪ ({p.detail ?? fa(p.value)})
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}

/** Loading placeholder for a row of tiles (used as a Suspense fallback). */
export function TilesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" aria-busy>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-surface-muted" />
      ))}
    </div>
  );
}
