import { Badge } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { toPersianDigits } from "@/lib/normalize";
import { COMPETENCY_CATEGORIES } from "@/modules/competencies/categories";
import type { ProfileRow } from "../schema";

const fa = (n: number | null) => (n === null ? "—" : toPersianDigits(n));

function GapCell({ r }: { r: ProfileRow }) {
  if (r.gap === null) return <span className="text-muted-foreground">—</span>;
  if (r.gap <= 0) return <Badge tone="success">در حد انتظار</Badge>;
  return <Badge tone="danger">کسری {toPersianDigits(r.gap)}</Badge>;
}

/**
 * The competency profile as a plain table, grouped by category (D-816): score and level, the
 * expected score, the gap and the peer average. Replaces the bullet chart, whose reference marks
 * were hard to read; the comparisons are drawn by `CompetencyCharts`.
 */
export function ProfileTable({ rows }: { rows: ProfileRow[] }) {
  const groups = COMPETENCY_CATEGORIES.map((c) => ({
    ...c,
    rows: rows.filter((r) => r.category === c.value),
  })).filter((g) => g.rows.length);
  if (!groups.length) return <p className="text-sm text-muted-foreground">نیم‌رخی ثبت نشده است.</p>;
  return (
    <TableFrame>
      <Table>
        <thead>
          <tr>
            {["شایستگی", "نمره (از ۱۰۰)", "سطح", "مورد انتظار", "وضعیت", "میانگین افراد"].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.value}>
            <tr className="bg-surface-muted/50">
              <td colSpan={6} className="text-xs font-semibold">
                شایستگی‌های {g.label}
              </td>
            </tr>
            {g.rows.map((r) => (
              <tr key={r.competencyId} className="tabular-nums">
                <td>
                  {r.name}
                  {r.scoring === "descriptive" && (
                    <span className="ms-1 text-xs text-muted-foreground">(توصیفی)</span>
                  )}
                </td>
                <td className="font-medium">
                  {r.scoring === "gate" ? (
                    r.passed === null ? (
                      "—"
                    ) : (
                      <Badge tone={r.passed ? "success" : "danger"}>{r.passed ? "قبول" : "رد"}</Badge>
                    )
                  ) : (
                    fa(r.score)
                  )}
                </td>
                <td>{r.level ?? "—"}</td>
                <td>{fa(r.expectedScore)}</td>
                <td>
                  <GapCell r={r} />
                </td>
                <td>
                  {fa(r.average)}
                  {r.peers > 0 && (
                    <span className="ms-1 text-xs text-muted-foreground">
                      ({toPersianDigits(r.peers)} نفر)
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </Table>
    </TableFrame>
  );
}
