import { ChartFigure } from "@/components/charts/figure";
import { Badge } from "@/components/ui/layout";
import type { CompetencyCategory } from "@/modules/competencies/categories";
import { expectationInsight, peerInsight, type Insight, type Verdict } from "../insights";
import type { ProfileRow } from "../schema";

const PERSON = "نمره‌ی فرد";
const AVERAGE = "میانگین افراد";
const DESCRIPTION =
  "نمره‌ی فرد در برابر میانگین همه‌ی افرادی که در همین شایستگی نتیجه‌ی نهایی دارند (از ۱۰۰)";

type VerdictLabels = Record<Verdict, { label: string; tone: "success" | "info" | "warning" | "neutral" }>;
const PEER_LABELS: VerdictLabels = {
  above: { label: "بهتر از میانگین", tone: "success" },
  level: { label: "هم‌سطح میانگین", tone: "info" },
  below: { label: "ضعیف‌تر از میانگین", tone: "warning" },
  alone: { label: "بدون مقایسه", tone: "neutral" },
};
const EXPECTATION_LABELS: VerdictLabels = {
  above: { label: "در حد انتظار", tone: "success" },
  level: { label: "بخشی در حد انتظار", tone: "info" },
  below: { label: "پایین‌تر از انتظار", tone: "warning" },
  alone: { label: "بدون مقایسه", tone: "neutral" },
};

/** Scored rows of one category (gates have no number to chart). */
const rowsOf = (rows: ProfileRow[], category: CompetencyCategory) =>
  rows.filter((r) => r.category === category && r.scoring !== "gate" && r.score !== null);

/** One chart height for a list of rows (wrapped Persian labels need ~60px per row). */
const barsHeight = (count: number) => Math.max(200, 64 + count * 60);

/** The analysis under a chart, pinned to the bottom of its card so neighbours line up (D-817). */
function InsightNote({ insight, labels }: { insight: Insight | null; labels: VerdictLabels }) {
  if (!insight) return null;
  const v = labels[insight.verdict];
  return (
    <div className="mt-auto flex flex-col gap-1.5 rounded-lg border border-border bg-surface-muted/60 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={v.tone}>{v.label}</Badge>
        <span className="font-medium">{insight.headline}</span>
      </div>
      {insight.details.length > 0 && (
        <ul className="list-disc space-y-0.5 ps-5 text-xs leading-6 text-muted-foreground">
          {insight.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Charts of the latest profile (D-816..D-818): each category against the peer average (one shared
 * height so paired cards line up), and for the specialized competencies a gap chart — how far each
 * is above (green) or below (orange) the model’s expected level. A lone last card spans the row.
 */
export function CompetencyCharts({ rows }: { rows: ProfileRow[] }) {
  const groups = (
    [
      ["شایستگی‌های عمومی", rowsOf(rows, "general")],
      ["شایستگی‌های تخصصی", rowsOf(rows, "specialized")],
      ["شایستگی‌های سازمانی", rowsOf(rows, "organizational")],
      ["شایستگی‌های روانشناختی", rowsOf(rows, "psychological")],
    ] as [string, ProfileRow[]][]
  ).filter(([, r]) => r.length);
  if (!groups.length)
    return <p className="text-sm text-muted-foreground">شایستگی نمره‌داری در نیم‌رخ نیست.</p>;

  const height = barsHeight(Math.max(...groups.map(([, r]) => r.length)));
  const specialized = rowsOf(rows, "specialized").filter((r) => r.expectedScore !== null);
  const gap = specialized.map((r) => r.score! - r.expectedScore!);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2">
        {groups.map(([title, r]) => (
          <ChartFigure
            key={title}
            type="bar"
            horizontal
            max={100}
            title={title}
            description={DESCRIPTION}
            labels={r.map((x) => x.name)}
            series={[
              { label: PERSON, data: r.map((x) => x.score), tone: "primary" },
              { label: AVERAGE, data: r.map((x) => x.average), tone: "muted" },
            ]}
            height={height}
            footer={<InsightNote insight={peerInsight(r)} labels={PEER_LABELS} />}
          />
        ))}
      </div>
      {specialized.length > 0 && (
        <ChartFigure
          type="bar"
          horizontal
          stacked
          unit="امتیاز"
          title="نیم‌رخ تخصصی: فاصله تا سطح مورد انتظار"
          description="هر میله فاصله‌ی نمره‌ی فرد با سطح مورد انتظار مدل شایستگی است؛ سبز: بالاتر از انتظار، نارنجی: کسری"
          labels={specialized.map((r) => r.name)}
          series={[
            { label: "بالاتر از انتظار", data: gap.map((d) => (d >= 0 ? d : null)), tone: "chart-3" },
            { label: "کسری", data: gap.map((d) => (d < 0 ? d : null)), tone: "chart-2" },
          ]}
          height={barsHeight(specialized.length)}
          footer={<InsightNote insight={expectationInsight(specialized)} labels={EXPECTATION_LABELS} />}
        />
      )}
    </div>
  );
}
