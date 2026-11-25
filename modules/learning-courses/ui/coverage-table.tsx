import Link from "next/link";
import { toPersianDigits } from "@/lib/normalize";
import { MODELS_HREF } from "@/modules/competency-models/rules";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import type { CourseCoverageCell, CourseCoverageRow } from "../schema";

function Cell({ c }: { c: CourseCoverageCell }) {
  if (!c.model) return <span className="text-muted-foreground">بدون مدل شایستگی</span>;
  if (!c.total) return <span className="text-muted-foreground">مدل شایستگی نمره‌دار ندارد</span>;
  const covered = c.total - c.uncovered.length;
  const tone = !c.uncovered.length ? "text-success" : covered ? "text-warning" : "text-danger";
  return (
    <div className="flex flex-col gap-1">
      <span className={tone}>
        {toPersianDigits(covered)} از {toPersianDigits(c.total)} شایستگی دوره دارد
      </span>
      <span className="text-xs text-muted-foreground">
        {toPersianDigits(c.courses)} دوره ·{" "}
        <Link href={`${MODELS_HREF}/${c.model.id}`} className="hover:underline">
          {c.model.name}
        </Link>
      </span>
      {c.uncovered.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">بدون دوره</summary>
          <ul className="mt-1 list-disc ps-4 leading-6">
            {c.uncovered.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Job family × level: how much of the expected competencies the catalogue can develop. */
export function CourseCoverageTable({ rows }: { rows: CourseCoverageRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-xs text-muted-foreground">
          <tr>
            <th className="p-2 text-start font-medium">گروه شغلی</th>
            {MANAGEMENT_LEVELS.map((l) => (
              <th key={l.value} className="p-2 text-start font-medium">
                {l.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.familyId} className="border-t border-border align-top">
              <td className="p-2 font-medium">{r.familyName}</td>
              {r.cells.map((c) => (
                <td key={c.level} className="p-2">
                  <Cell c={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
