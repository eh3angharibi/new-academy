import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon, DashboardIcon, EditIcon } from "@/components/ui/icons";
import { Badge, Card, CardTitle, DetailList, PageHeader } from "@/components/ui/layout";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import {
  LEARNING_HREF,
  PLANS_API,
  PLANS_HREF,
  PLANS_TITLE,
  planStatusOf,
} from "@/modules/learning-plans/kinds";
import { getPlanDto, listPlanItems } from "@/modules/learning-plans/service";
import { GenerateButton, PlanItemTable } from "@/modules/learning-plans/ui/plan-parts";

const fa = (n: number | null) => formatNumberFa(n);
const rial = (n: number | null) => (n === null ? "—" : `${formatNumberFa(n)} ریال`);

function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{title}</CardTitle>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

export default async function PlanPage({ params }: PageProps<"/admin/learning/plans/[id]">) {
  await learningPage();
  const plan = await getPlanDto((await params).id);
  if (!plan) notFound();
  const items = await listPlanItems(plan.id);
  const open = plan.status !== "closed";
  const runs = items.reduce((a, i) => a + i.actual.runs, 0);
  const people = items.reduce((a, i) => a + i.actual.participants, 0);
  const cost = items.reduce((a, i) => a + i.actual.cost, 0);
  return (
    <>
      <PageHeader
        title={plan.title}
        description={`${PLANS_TITLE} · سال ${fa(plan.year)}`}
        actions={
          <>
            <LinkButton href={PLANS_HREF} variant="outline" icon={<BackIcon />}>
              {PLANS_TITLE}
            </LinkButton>
            <LinkButton
              href={`${LEARNING_HREF}?year=${plan.year}`}
              variant="outline"
              icon={<DashboardIcon />}
            >
              نمای کلان سال
            </LinkButton>
            <LinkButton href={`${PLANS_HREF}/${plan.id}/edit`} icon={<EditIcon />}>
              ویرایش و هدف‌ها
            </LinkButton>
            {runs === 0 && (
              <DeleteButton
                url={`${PLANS_API}/${plan.id}`}
                what={`«${plan.title}»`}
                redirectTo={PLANS_HREF}
                size="md"
              />
            )}
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            {
              label: "وضعیت",
              value: <Badge tone={planStatusOf(plan.status).tone}>{plan.statusLabel}</Badge>,
            },
            {
              label: "مصوبه",
              value: plan.approvedAt
                ? `${formatDateFa(plan.approvedAt)}${plan.approvalRef ? ` · ${plan.approvalRef}` : ""}`
                : null,
            },
            { label: "سرانه‌ی ساعت هدف", value: `${fa(plan.targetHoursPerPerson)} ساعت در سال` },
            { label: "مشارکت هدف", value: `${fa(plan.targetParticipationPercent)}٪` },
            {
              label: "بودجه‌ی کل",
              value:
                plan.budget === null ? `جمع ردیف‌ها: ${rial(plan.totals.plannedBudget)}` : rial(plan.budget),
            },
            { label: "هزینه‌ی واقعی تا امروز", value: rial(cost) },
            { label: "اجرا (برنامه / انجام)", value: `${fa(plan.totals.plannedRuns)} / ${fa(runs)}` },
            {
              label: "نفر (برنامه / ثبت‌نام)",
              value: `${fa(plan.totals.plannedParticipants)} / ${fa(people)}`,
            },
          ]}
        />
        {plan.description && <p className="mt-4 whitespace-pre-line text-sm leading-7">{plan.description}</p>}
        {plan.targets.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            <h3 className="text-sm font-semibold">هدف اختصاصی هلدینگ‌ها</h3>
            <ul className="flex flex-wrap gap-2 text-xs">
              {plan.targets.map((t) => (
                <li key={t.orgUnitId} className="rounded-full bg-surface-muted px-3 py-1">
                  {t.name}: {fa(t.targetHoursPerPerson)} ساعت · {fa(t.targetParticipationPercent)}٪
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Section
        title={`دوره‌های برنامه (${fa(items.length)})`}
        actions={
          open && (
            <>
              <GenerateButton planId={plan.id} />
              <LinkButton href={`${PLANS_HREF}/${plan.id}/items/new`} size="sm" icon={<AddIcon />}>
                افزودن دوره
              </LinkButton>
            </>
          )
        }
      >
        <PlanItemTable planId={plan.id} rows={items} open={open} />
      </Section>
    </>
  );
}
