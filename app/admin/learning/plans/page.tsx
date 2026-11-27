import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Badge, Card, PageHeader } from "@/components/ui/layout";
import { formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import {
  LEARNING_HREF,
  LEARNING_TITLE,
  PLANS_HREF,
  PLANS_TITLE,
  planStatusOf,
} from "@/modules/learning-plans/kinds";
import { planService } from "@/modules/learning-plans/service";

export const metadata = { title: PLANS_TITLE };

const fa = (n: number | null) => formatNumberFa(n);

export default async function PlansPage() {
  const user = await learningPage();
  const plans = await planService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title={PLANS_TITLE}
        description="هر سال شمسی یک برنامه: هدف‌های کلان، هدف هلدینگ‌ها و دوره‌های برنامه‌ریزی‌شده به تفکیک فصل"
        actions={
          <>
            <LinkButton href={LEARNING_HREF} variant="outline" icon={<BackIcon />}>
              {LEARNING_TITLE}
            </LinkButton>
            <LinkButton href={`${PLANS_HREF}/new`} icon={<AddIcon />}>
              برنامه‌ی جدید
            </LinkButton>
          </>
        }
      />
      {plans.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => (
            <Link key={p.id} href={`${PLANS_HREF}/${p.id}`} className="group">
              <Card className="h-full transition group-hover:border-primary/60 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-3xl font-black tabular-nums text-primary">
                    {toPersianDigits(p.year)}
                  </span>
                  <Badge tone={planStatusOf(p.status).tone}>{p.statusLabel}</Badge>
                </div>
                <p className="mt-2 font-semibold">{p.title}</p>
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <li>سرانه: {fa(p.targetHoursPerPerson)} ساعت</li>
                  <li>مشارکت: {fa(p.targetParticipationPercent)}٪</li>
                  <li>{fa(p.totals.items)} دوره</li>
                  <li>
                    {fa(p.totals.plannedRuns)} اجرا · {fa(p.totals.plannedParticipants)} نفر
                  </li>
                </ul>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <p className="text-sm text-muted-foreground">هنوز برنامه‌ای تدوین نشده است.</p>
        </Card>
      )}
    </>
  );
}
