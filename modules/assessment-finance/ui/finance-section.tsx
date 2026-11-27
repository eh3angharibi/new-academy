import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, ContractIcon, WarningIcon } from "@/components/ui/icons";
import { Badge, Card, CardTitle } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { CONTRACTS_HREF, contractStatusOf, costsHref, currencyOf, formatMoney } from "../kinds";
import type { CentreFinanceDto } from "../schema";
import { CostTable, PeopleCostTable } from "./finance-tables";

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warning" | "success" }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className={
          tone === "warning" ? "mt-1 font-semibold tabular-nums text-warning" : "mt-1 font-semibold tabular-nums"
        }
      >
        {value}
      </div>
    </div>
  );
}

/**
 * «امور مالی کانون» on the centre page — rendered only for `admin.assessment_finance` (D-1407).
 * Every number is computed from contract shares and cost rows (D-1405).
 */
export function FinanceSection({ centerId, f }: { centerId: string; f: CentreFinanceDto }) {
  return (
    <Card className="mt-4" id="finance">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">امور مالی کانون</CardTitle>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={CONTRACTS_HREF} variant="outline" size="sm" icon={<ContractIcon />}>
            قراردادها
          </LinkButton>
          <LinkButton href={`${CONTRACTS_HREF}/new?centerId=${centerId}`} variant="outline" size="sm" icon={<AddIcon />}>
            قرارداد جدید
          </LinkButton>
          <LinkButton href={`${costsHref(centerId)}/new`} size="sm" icon={<AddIcon />}>
            ثبت هزینه
          </LinkButton>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {f.totals.length === 0 && (
          <p className="text-sm text-muted-foreground">برای این کانون هنوز قرارداد یا هزینه‌ای ثبت نشده است.</p>
        )}
        {f.totals.map((t) => (
          <div key={t.currency} className="flex flex-col gap-2">
            {f.totals.length > 1 && <span className="text-sm font-medium">{currencyOf(t.currency).label}</span>}
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Stat label="سهم قراردادها از این کانون" value={formatMoney(t.contractShare, t.currency)} />
              <Stat label="جمع هزینه‌های ثبت‌شده" value={formatMoney(t.costs, t.currency)} />
              <Stat label="هزینه‌ی مستقیم افراد" value={formatMoney(t.direct, t.currency)} />
              <Stat label="سهم افراد از هزینه‌ی مشترک" value={formatMoney(t.shared, t.currency)} />
              <Stat label={`تعداد شرکت‌کنندگان`} value={toPersianDigits(f.candidates)} />
              <Stat
                label="اختلاف سهم قرارداد و هزینه‌ها"
                value={t.difference === 0 ? "بدون اختلاف" : formatMoney(t.difference, t.currency)}
                tone={t.difference === 0 ? "success" : "warning"}
              />
            </div>
          </div>
        ))}

        {f.issues.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm">
            {f.issues.map((i, n) => (
              <li key={n} className="flex items-start gap-2">
                <WarningIcon className={i.level === "warning" ? "mt-0.5 size-4 text-warning" : "mt-0.5 size-4 text-muted-foreground"} />
                <span>{i.message}</span>
              </li>
            ))}
            <li className="text-xs text-muted-foreground">
              اختلاف‌ها فقط نمایش داده می‌شوند و سامانه هیچ مبلغی را خودکار اصلاح نمی‌کند.
            </li>
          </ul>
        )}

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">قراردادهای مرتبط</span>
          {f.contracts.length ? (
            <ul className="flex flex-col gap-1 text-sm">
              {f.contracts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2">
                  <Link className="font-medium text-primary hover:underline" href={`${CONTRACTS_HREF}/${c.id}/edit`}>
                    {c.number} — {c.title}
                  </Link>
                  <span className="text-muted-foreground">{c.provider}</span>
                  <Badge tone={contractStatusOf(c.status).tone}>{c.statusLabel}</Badge>
                  <span className="tabular-nums">
                    سهم این کانون {formatMoney(c.share, c.currency)} از {formatMoney(c.totalAmount, c.currency)}
                  </span>
                  {c.basis && <span className="text-xs text-muted-foreground">({c.basis})</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">قراردادی این کانون را پوشش نمی‌دهد.</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">هزینه‌ها</span>
          <CostTable centerId={centerId} rows={f.costs} />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">هزینه‌ی هر شرکت‌کننده</span>
          <PeopleCostTable rows={f.people} />
        </div>
      </div>
    </Card>
  );
}
