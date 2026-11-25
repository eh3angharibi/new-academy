import { ActiveBadge, Badge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import type { PathDto } from "../schema";

export const scopeText = (p: Pick<PathDto, "family" | "levelLabels">) =>
  `${p.family?.name ?? "همه‌ی گروه‌های شغلی"} · ${p.levelLabels.length ? p.levelLabels.join("، ") : "همه‌ی سطوح"}`;

const fa = (n: number) => toPersianDigits(String(n).replace(".", "٫"));

/** Stages as columns (right to left), courses as cards; required solid, optional dashed. */
export function StageFlow({ p }: { p: PathDto }) {
  if (!p.steps.length) return <p className="text-sm text-muted-foreground">گامی تعریف نشده است.</p>;
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {p.stages.map((stage, i) => (
        <div key={stage} className="flex min-w-52 flex-1 items-stretch gap-3">
          <section className="flex flex-1 flex-col gap-2 rounded-xl bg-surface-muted p-3">
            <h4 className="text-xs font-bold text-muted-foreground">مرحله‌ی {toPersianDigits(stage)}</h4>
            {p.steps
              .filter((s) => s.stage === stage)
              .map((s) => (
                <div
                  key={s.courseId}
                  className={`rounded-lg bg-surface p-2 text-sm ${s.isRequired ? "border border-primary/40" : "border border-dashed border-border"}`}
                >
                  <div className="font-medium">{s.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{fa(s.hours)} ساعت</span>
                    {s.isRequired ? <Badge tone="primary">الزامی</Badge> : <Badge>اختیاری</Badge>}
                    {!s.courseActive && <Badge tone="danger">دوره غیرفعال</Badge>}
                  </div>
                  {s.note && <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>}
                </div>
              ))}
          </section>
          {i < p.stages.length - 1 && (
            <span aria-hidden className="self-center text-lg text-muted-foreground">
              ←
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Facts of a path for the list popup and its page. */
export function PathSummary({ p }: { p: PathDto }) {
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "دامنه", value: scopeText(p) },
          { label: "مراحل", value: toPersianDigits(p.stages.length) },
          {
            label: "دوره‌ها",
            value: `${toPersianDigits(p.steps.length)} (${toPersianDigits(p.steps.filter((s) => s.isRequired).length)} الزامی)`,
          },
          { label: "ساعت دوره‌های الزامی", value: `${fa(p.requiredHours)} ساعت` },
          { label: "وضعیت", value: <ActiveBadge active={p.isActive} /> },
        ]}
      />
      {p.description && <p className="whitespace-pre-line text-sm leading-7">{p.description}</p>}
      <StageFlow p={p} />
    </div>
  );
}

/** Thin progress bar 0..100. */
export function ProgressBar({
  value,
  tone = "primary",
}: {
  value: number;
  tone?: "primary" | "success" | "warning" | "danger";
}) {
  const color = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[
    tone
  ];
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
