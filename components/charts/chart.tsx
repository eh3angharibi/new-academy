"use client";

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartData,
  type ChartOptions,
  type Plugin,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  Tooltip,
} from "chart.js";
import { useEffect, useState } from "react";
import { Chart } from "react-chartjs-2";
import { formatNumberFa } from "@/lib/date-fa";

/*
 * The one Chart.js wrapper (D-1101). Only the parts we use are registered (tree-shaken, ~60 KB gz),
 * and the bundle loads only on pages that render a chart. Colours come from the CSS tokens, so
 * light/dark follow the theme; RTL: value axis on the right, category axis flows right→left.
 */
ChartJS.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
);

/**
 * `primary` = the single-hue default; `muted` = context/target; `chart-N` = categorical slot N;
 * `success` / `warning` = per-bar status against a reference (meets / below the line).
 */
export type SeriesTone =
  | "primary"
  | "muted"
  | "success"
  | "warning"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5"
  | "chart-6";

export type ChartSeries = {
  label: string;
  data: (number | null)[];
  tone?: SeriesTone;
  /** Line only: dashed (a target or a reference). */
  dashed?: boolean;
  /** Bar only: one tone per bar (status colouring); always pair it with a `reference` or a legend text. */
  pointTones?: SeriesTone[];
};

export type ChartProps = {
  /** `radar`: one spoke per label, every series a closed polygon (profiles of 3–12 items). */
  type: "bar" | "line" | "radar";
  labels: string[];
  series: ChartSeries[];
  /** Bar only: bars grow from the right edge (ranked comparisons with long Persian labels). */
  horizontal?: boolean;
  stacked?: boolean;
  /** Appended to values in tooltips («نفر», «ساعت», «٪»). */
  unit?: string;
  /** Fixed top of the value axis (e.g. 100 for 0–100 scores), so charts are comparable. */
  max?: number;
  height?: number;
  /** A dashed line across the value axis (a threshold such as «حد رضایت»), named under the chart. */
  reference?: { value: number; label: string };
  /** Accessible name of the canvas. */
  ariaLabel: string;
};

type Palette = Record<SeriesTone | "grid" | "text" | "surface" | "font", string>;

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    primary: v("--brand-primary"),
    muted: v("--muted-foreground"),
    success: v("--success"),
    warning: v("--warning"),
    "chart-1": v("--chart-1"),
    "chart-2": v("--chart-2"),
    "chart-3": v("--chart-3"),
    "chart-4": v("--chart-4"),
    "chart-5": v("--chart-5"),
    "chart-6": v("--chart-6"),
    grid: v("--border"),
    text: v("--muted-foreground"),
    surface: v("--surface"),
    font: getComputedStyle(document.body).fontFamily,
  };
}

/** Reads the tokens and points Chart.js's default font at the app font (Vazirmatn). */
function loadPalette(): Palette {
  const p = readPalette();
  ChartJS.defaults.font.family = p.font;
  return p;
}

/** Re-reads the tokens whenever the theme attribute on <html> changes. */
function usePalette(): Palette | null {
  const [palette, setPalette] = useState<Palette | null>(null);
  useEffect(() => {
    const update = () => setPalette(loadPalette());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);
  return palette;
}

const fa = (n: number) => formatNumberFa(n);

/** Long category names on several lines (word-wrapped at ~`width` characters) instead of cut off. */
export function wrapLabel(label: string, width = 22): string | string[] {
  if (label.length <= width) return label;
  const lines: string[] = [];
  let line = "";
  for (const word of label.split(/\s+/)) {
    if (line && (line + " " + word).length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

export function ChartView({
  type,
  labels,
  series,
  horizontal = false,
  stacked = false,
  unit = "",
  max,
  height = 240,
  reference,
  ariaLabel,
}: ChartProps) {
  const p = usePalette();
  if (!p) return <div style={{ height }} className="animate-pulse rounded-lg bg-surface-muted" aria-hidden />;

  if (type === "radar") return <RadarView {...{ labels, series, unit, max, height, ariaLabel, p }} />;
  const isLine = type === "line";
  const data: ChartData<"bar" | "line"> = {
    labels: labels.map((l) => wrapLabel(l)),
    datasets: series.map((s) => {
      const color = p[s.tone ?? "primary"];
      return isLine
        ? {
            type: "line" as const,
            label: s.label,
            data: s.data,
            borderColor: color,
            backgroundColor: color,
            borderWidth: 2,
            borderDash: s.dashed ? [6, 4] : undefined,
            pointRadius: 0,
            pointHoverRadius: 4,
            pointHoverBorderColor: p.surface,
            pointHoverBorderWidth: 2,
            tension: 0.25,
            spanGaps: true,
          }
        : {
            type: "bar" as const,
            label: s.label,
            data: s.data,
            backgroundColor: s.pointTones ? s.pointTones.map((t) => p[t]) : color,
            borderRadius: 4,
            borderSkipped: "start" as const,
            maxBarThickness: 28,
            // 2px surface gap between adjacent / stacked fills.
            borderColor: p.surface,
            borderWidth: !stacked ? 0 : horizontal ? { left: 1, right: 1 } : { top: 1, bottom: 1 },
          };
    }),
  };

  const valueAxis = {
    beginAtZero: true,
    max,
    stacked,
    grid: { color: p.grid, drawTicks: false },
    border: { display: false },
    ticks: { color: p.text, padding: 6, maxTicksLimit: 5, callback: (v: number | string) => fa(Number(v)) },
  };
  const categoryAxis = {
    stacked,
    grid: { display: false },
    border: { color: p.grid },
    ticks: { color: p.text, autoSkip: true, maxRotation: 0 },
  };

  const options: ChartOptions<"bar" | "line"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    locale: "fa-IR",
    indexAxis: horizontal ? "y" : "x",
    interaction: isLine ? { mode: "index", intersect: false } : { mode: "nearest", intersect: true },
    scales: horizontal
      ? { x: { ...valueAxis, reverse: true }, y: { ...categoryAxis, position: "right" } }
      : { x: { ...categoryAxis, reverse: true }, y: { ...valueAxis, position: "right" } },
    plugins: {
      legend: {
        display: series.length > 1,
        position: "top",
        align: "start",
        rtl: true,
        textDirection: "rtl",
        labels: { color: p.text, usePointStyle: true, boxWidth: 8, boxHeight: 8, font: { family: p.font } },
      },
      tooltip: {
        rtl: true,
        textDirection: "rtl",
        titleFont: { family: p.font },
        bodyFont: { family: p.font },
        callbacks: {
          label: (ctx) => {
            const raw = ctx.parsed[horizontal ? "x" : "y"];
            const value = raw == null ? "—" : `${fa(raw)}${unit ? ` ${unit}` : ""}`;
            return series.length > 1 ? `${ctx.dataset.label}: ${value}` : value;
          },
        },
      },
    },
  };

  const plugins = reference ? [referenceLine(reference.value, horizontal, p.text)] : [];
  return (
    <div className="flex flex-col gap-1">
      <div style={{ height }} className="relative">
        <Chart
          type={type}
          data={data}
          options={options}
          plugins={plugins}
          aria-label={ariaLabel}
          role="img"
        />
      </div>
      {reference && (
        <p className="text-xs text-muted-foreground">
          خط‌چین: {reference.label} ({fa(reference.value)}
          {unit && ` ${unit}`})
        </p>
      )}
    </div>
  );
}

/** Draws the reference value as a dashed line across the plot area (no annotation plugin needed). */
function referenceLine(value: number, horizontal: boolean, color: string): Plugin<"bar" | "line"> {
  return {
    id: "reference-line",
    afterDatasetsDraw(chart) {
      const { ctx, chartArea: a } = chart;
      const at = chart.scales[horizontal ? "x" : "y"].getPixelForValue(value);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(at, a.top);
        ctx.lineTo(at, a.bottom);
      } else {
        ctx.moveTo(a.left, at);
        ctx.lineTo(a.right, at);
      }
      ctx.stroke();
      ctx.restore();
    },
  };
}

/** A 6-digit hex colour with an alpha (radar fills); other formats are returned unchanged. */
const withAlpha = (color: string, alpha: string) =>
  /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;

function RadarView({
  labels,
  series,
  unit,
  max,
  height,
  ariaLabel,
  p,
}: Pick<ChartProps, "labels" | "series" | "unit" | "max" | "ariaLabel"> & { height: number; p: Palette }) {
  const data: ChartData<"radar"> = {
    labels: labels.map((l) => wrapLabel(l, 18)),
    datasets: series.map((s) => {
      const color = p[s.tone ?? "primary"];
      return {
        label: s.label,
        data: s.data,
        borderColor: color,
        backgroundColor: s.dashed ? "transparent" : withAlpha(color, "2e"),
        borderWidth: 2,
        borderDash: s.dashed ? [6, 4] : undefined,
        pointRadius: 3,
        pointBackgroundColor: color,
        pointBorderColor: p.surface,
        pointHoverRadius: 5,
        fill: !s.dashed,
      };
    }),
  };
  const options: ChartOptions<"radar"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    locale: "fa-IR",
    layout: { padding: 8 },
    scales: {
      r: {
        min: 0,
        max,
        grid: { color: p.grid },
        angleLines: { color: p.grid },
        ticks: {
          color: p.text,
          backdropColor: "transparent",
          maxTicksLimit: 5,
          callback: (v) => fa(Number(v)),
        },
        pointLabels: { color: p.text, font: { family: p.font, size: 11 } },
      },
    },
    plugins: {
      legend: {
        display: series.length > 1,
        position: "top",
        align: "start",
        rtl: true,
        textDirection: "rtl",
        labels: { color: p.text, usePointStyle: true, boxWidth: 8, boxHeight: 8, font: { family: p.font } },
      },
      tooltip: {
        rtl: true,
        textDirection: "rtl",
        titleFont: { family: p.font },
        bodyFont: { family: p.font },
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${fa(Number(ctx.raw))}${unit ? ` ${unit}` : ""}`,
        },
      },
    },
  };
  return (
    <div style={{ height }} className="relative">
      <Chart type="radar" data={data} options={options} aria-label={ariaLabel} role="img" />
    </div>
  );
}
