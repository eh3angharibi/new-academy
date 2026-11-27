import { Badge, DetailList } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { entryKindOf, entryStatusOf } from "../kinds";
import type { EntryPathDto } from "../schema";

export const kindBadge = (p: Pick<EntryPathDto, "kind">) => {
  const k = entryKindOf(p.kind);
  return <Badge tone={k.tone}>{k.label}</Badge>;
};

export const statusBadge = (p: Pick<EntryPathDto, "status" | "isActive">) => {
  const s = entryStatusOf(p.status);
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={s.tone}>{s.label}</Badge>
      {!p.isActive && <Badge tone="danger">غیرفعال</Badge>}
    </span>
  );
};

/** «همه‌ی گروه‌های شغلی» or the target families. */
export const familiesText = (p: Pick<EntryPathDto, "families">) =>
  p.families.length ? p.families.map((f) => f.name).join("، ") : "همه‌ی گروه‌های شغلی";

export const levelsText = (p: Pick<EntryPathDto, "levelLabels">) =>
  p.levelLabels.length ? p.levelLabels.join("، ") : "همه‌ی سطوح";

/** «۱۴۰۳/۰۱/۱۵ تا ۱۴۰۳/۱۲/۲۹», «از …», or «—». */
export function periodText(p: Pick<EntryPathDto, "startDate" | "endDate">) {
  if (p.startDate && p.endDate) return `${formatDateFa(p.startDate)} تا ${formatDateFa(p.endDate)}`;
  if (p.startDate) return `از ${formatDateFa(p.startDate)}`;
  if (p.endDate) return `تا ${formatDateFa(p.endDate)}`;
  return "—";
}

/** Everything about a path: shared by the list popup and the path's own page. */
export function EntryPathSummary({ p }: { p: EntryPathDto }) {
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "نوع ورود", value: kindBadge(p) },
          { label: "وضعیت", value: statusBadge(p) },
          { label: "کد", value: p.code },
          { label: "بازه‌ی اجرا", value: periodText(p) },
          { label: "گروه‌های شغلی هدف", value: familiesText(p) },
          { label: "سطوح هدف", value: levelsText(p) },
          {
            label: "ورودی‌ها",
            value: `${toPersianDigits(p.stats.people)} نفر · ${toPersianDigits(p.stats.assignments)} انتصاب`,
          },
        ]}
      />
      {p.description && <p className="whitespace-pre-line text-sm leading-7">{p.description}</p>}
      <EntryPathBreakdown p={p} />
    </div>
  );
}

/** People who came in through the path, per job family × level. */
export function EntryPathBreakdown({ p }: { p: EntryPathDto }) {
  if (!p.stats.byFamily.length) {
    return <p className="text-sm text-muted-foreground">هنوز انتصابی با این نحوه‌ی ورود ثبت نشده است.</p>;
  }
  return (
    <TableFrame>
      <Table>
        <caption>ورودی‌ها به تفکیک گروه شغلی و سطح</caption>
        <thead>
          <tr>
            <th>گروه شغلی</th>
            <th>سطح</th>
            <th>تعداد افراد</th>
          </tr>
        </thead>
        <tbody>
          {p.stats.byFamily.map((c) => (
            <tr key={`${c.familyId}:${c.level}`}>
              <td>{c.familyName}</td>
              <td>{c.levelLabel}</td>
              <td className="tabular-nums">{toPersianDigits(c.people)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableFrame>
  );
}
