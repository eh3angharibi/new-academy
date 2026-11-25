import Link from "next/link";
import { toPersianDigits } from "@/lib/normalize";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { MODELS_HREF } from "../rules";
import type { CoverageRow } from "../schema";

/** Job family × level matrix of the approved model that applies; empty cells are gaps. */
export function CoverageTable({ rows }: { rows: CoverageRow[] }) {
  const gaps = rows.reduce((n, r) => n + r.cells.filter((c) => !c.model).length, 0);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {gaps
          ? `${toPersianDigits(gaps)} خانه بدون مدل تأییدشده است؛ افرادِ این گروه و سطح در کانون سطح مورد انتظار ندارند.`
          : "همه‌ی گروه‌ها و سطوح مدل تأییدشده دارند."}
      </p>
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
              <tr key={r.familyId} className="border-t border-border">
                <td className="p-2 font-medium">{r.familyName}</td>
                {r.cells.map((c) => (
                  <td key={c.level} className="p-2">
                    {c.model ? (
                      <Link href={`${MODELS_HREF}/${c.model.id}`} className="text-primary hover:underline">
                        {c.model.name}
                        <span className="ms-1 text-xs text-muted-foreground">
                          (ن{toPersianDigits(c.model.version)} · {toPersianDigits(c.model.items)} شایستگی)
                        </span>
                      </Link>
                    ) : (
                      <span className="text-danger">بدون مدل</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
