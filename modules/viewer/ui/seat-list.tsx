import { Badge } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { formatDateFa } from "@/lib/date-fa";
import type { MySeat } from "../job";
import { StatusBadge } from "./parts";

/** Seats of the person (read-only): title, family/level, unit path, period and status. */
export function SeatList({ seats }: { seats: MySeat[] }) {
  return (
    <TableFrame>
      <Table>
        <thead>
          <tr>
            <th>سمت</th>
            <th>گروه شغلی / سطح</th>
            <th>واحد سازمانی</th>
            <th>از</th>
            <th>تا</th>
            <th>وضعیت</th>
          </tr>
        </thead>
        <tbody>
          {seats.map((s) => (
            <tr key={s.id}>
              <td>
                <span className="font-medium">{s.jobTitle}</span>
                {!s.isPrimary && (
                  <Badge className="ms-1.5" tone="info">
                    هم‌زمان
                  </Badge>
                )}
                {s.entryPath && <span className="block text-xs text-muted-foreground">{s.entryPath}</span>}
              </td>
              <td>
                {s.family}
                <span className="block text-xs text-muted-foreground">{s.levelLabel}</span>
              </td>
              <td className="text-xs">{s.unitPath.join(" ← ") || "—"}</td>
              <td className="whitespace-nowrap">{formatDateFa(s.from)}</td>
              <td className="whitespace-nowrap">{s.to ? formatDateFa(s.to) : "ادامه دارد"}</td>
              <td>
                <StatusBadge label={s.statusLabel} tone={s.statusTone} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableFrame>
  );
}
