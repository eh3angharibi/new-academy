import type { ReactNode } from "react";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { can } from "@/lib/access";
import { AddIcon, BackIcon, EditIcon, UsersIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { candidateService } from "@/modules/assessment-candidates/service";
import { CandidateTable } from "@/modules/assessment-candidates/ui/candidate-table";
import { AC_HREF, AC_TITLE, CENTERS_API } from "@/modules/assessment-centers/kinds";
import {
  CenterFacts,
  ExerciseMatrix,
  TeamList,
  qualityText,
} from "@/modules/assessment-centers/ui/center-parts";
import { centerItemPage } from "@/modules/assessment-centers/ui/page-context";
import { criterionAverages, reviewService } from "@/modules/center-reviews/service";
import { CriterionBars, ReviewTable } from "@/modules/center-reviews/ui/review-parts";
import { centreFinanceDto } from "@/modules/assessment-finance/costs";
import { FinanceSection } from "@/modules/assessment-finance/ui/finance-section";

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

export default async function CenterPage({ params }: PageProps<"/admin/assessment-center/[id]">) {
  const { user, item } = await centerItemPage((await params).id);
  const q = new URLSearchParams({ centerId: item.id });
  // Finance is loaded (and shown) only for `admin.assessment_finance` (D-1407).
  const finance = can(user, "admin.assessment_finance");
  const [candidates, reviews, money] = await Promise.all([
    candidateService.list(user, q),
    reviewService.list(user, q),
    finance ? centreFinanceDto(item.id) : null,
  ]);
  const base = `${AC_HREF}/${item.id}`;
  return (
    <>
      <PageHeader
        title={item.title}
        description={`${AC_TITLE} · ${item.code} · ${item.statusLabel}`}
        actions={
          <>
            <LinkButton href={AC_HREF} variant="outline" icon={<BackIcon />}>
              {AC_TITLE}
            </LinkButton>
            <LinkButton href={`${base}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`${CENTERS_API}/${item.id}`}
              what={`کانون «${item.title}»`}
              redirectTo={AC_HREF}
              size="md"
            />
          </>
        }
      />
      <Card>
        <CenterFacts c={item} />
      </Card>

      <Section
        title="تیم ارزیابان"
        actions={
          <LinkButton href={`${base}/team`} variant="outline" size="sm" icon={<UsersIcon />}>
            تعیین تیم
          </LinkButton>
        }
      >
        <TeamList c={item} />
      </Section>

      <Section
        title="تمرین‌ها و شایستگی‌ها"
        actions={
          <LinkButton href={`${base}/exercises`} variant="outline" size="sm" icon={<EditIcon />}>
            تعیین تمرین‌ها
          </LinkButton>
        }
      >
        <ExerciseMatrix c={item} />
      </Section>

      <Section
        title="شرکت‌کنندگان"
        actions={
          <LinkButton href={`${base}/candidates/new`} size="sm" icon={<AddIcon />}>
            معرفی شرکت‌کننده
          </LinkButton>
        }
      >
        <CandidateTable centerId={item.id} rows={candidates} />
      </Section>

      <Section
        title={`ارزیابی کیفیت کانون — ${qualityText(item.quality)}`}
        actions={
          <LinkButton href={`${base}/reviews/new`} size="sm" icon={<AddIcon />}>
            ثبت فرم کیفیت
          </LinkButton>
        }
      >
        <div className="flex flex-col gap-4">
          <CriterionBars rows={criterionAverages(reviews)} />
          <ReviewTable centerId={item.id} rows={reviews} />
        </div>
      </Section>

      {money && <FinanceSection centerId={item.id} f={money} />}
    </>
  );
}
