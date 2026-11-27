import { Badge, Card, CardTitle, DetailList } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { formatDateFa } from "@/lib/date-fa";
import type { MyAssessment } from "../report-card";
import { StatusBadge } from "./parts";

const meetsBadge = (m: boolean | null) =>
  m === null ? (
    <span className="text-muted-foreground">—</span>
  ) : m ? (
    <Badge tone="success">در حد انتظار</Badge>
  ) : (
    <Badge tone="warning">نیازمند توسعه</Badge>
  );

/** One centre of the person: status, and after finalization levels + narrative (D-1709). */
export function AssessmentCard({ a }: { a: MyAssessment }) {
  return (
    <Card className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{a.center}</CardTitle>
        <StatusBadge label={a.statusLabel} tone={a.statusTone} />
      </div>
      <DetailList
        items={[
          { label: "کد کانون", value: <span dir="ltr">{a.centerCode}</span> },
          { label: "سمت هدف", value: a.target },
          {
            label: "زمان برگزاری",
            value: a.startDate
              ? `${formatDateFa(a.startDate)}${a.endDate && a.endDate !== a.startDate ? ` تا ${formatDateFa(a.endDate)}` : ""}`
              : null,
          },
          {
            label: "تاریخ نهایی‌شدن نتیجه",
            value: a.finalizedAt ? formatDateFa(a.finalizedAt) : "هنوز نهایی نشده",
          },
        ]}
      />
      {!a.finalized ? (
        <p className="mt-4 rounded-lg bg-surface-muted p-3 text-sm text-muted-foreground">
          نتیجه‌ی این کانون هنوز نهایی نشده است؛ پس از جمع‌بندی و نهایی‌شدن، سطح شایستگی‌ها و بازخورد کانون
          همین‌جا نمایش داده می‌شود.
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          {(a.strengths || a.developmentAreas) && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-success/30 bg-success/5 p-3">
                <h3 className="mb-1 text-sm font-bold">نقاط قوت</h3>
                <p className="whitespace-pre-line text-sm">{a.strengths || "—"}</p>
              </div>
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
                <h3 className="mb-1 text-sm font-bold">زمینه‌های توسعه</h3>
                <p className="whitespace-pre-line text-sm">{a.developmentAreas || "—"}</p>
              </div>
            </div>
          )}
          {a.competencies.length ? (
            <TableFrame>
              <Table>
                <caption className="sr-only">نیم‌رخ شایستگی</caption>
                <thead>
                  <tr>
                    <th>شایستگی</th>
                    <th>دسته</th>
                    <th>سطح</th>
                    <th>نسبت به انتظار</th>
                  </tr>
                </thead>
                <tbody>
                  {a.competencies.map((c) => (
                    <tr key={c.name}>
                      <td className="font-medium">{c.name}</td>
                      <td>{c.categoryLabel}</td>
                      <td>{c.level ?? "—"}</td>
                      <td>{meetsBadge(c.meets)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableFrame>
          ) : (
            <p className="text-sm text-muted-foreground">نیم‌رخ شایستگی برای این کانون ثبت نشده است.</p>
          )}
        </div>
      )}
    </Card>
  );
}
