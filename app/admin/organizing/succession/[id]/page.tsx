import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon } from "@/components/ui/icons";
import { Badge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { personOptions } from "@/modules/assignments/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { Section } from "@/modules/organizing/ui/frame";
import {
  OPEN_NEED_STATUSES,
  SUCCESSION_HREF,
  SUCCESSION_TITLE,
  needStatusOf,
} from "@/modules/succession/kinds";
import { matchNeed } from "@/modules/succession/matching";
import { listCandidates, needService } from "@/modules/succession/service";
import { AddCandidateForm } from "@/modules/succession/ui/succession-forms";
import { CandidateTable, MatchTable } from "@/modules/succession/ui/succession-tables";

export const metadata = { title: "تطبیق جانشینی" };

export default async function NeedPage({ params }: PageProps<"/admin/organizing/succession/[id]">) {
  const { item: need } = await organizingItemPage(needService.get, (await params).id);
  const open = OPEN_NEED_STATUSES.includes(need.status);
  const [candidates, matches, people] = await Promise.all([
    listCandidates(need.id),
    open ? matchNeed(need.id) : Promise.resolve([]),
    open ? personOptions() : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHeader
        title={`${need.post.title} — ${need.post.unit}`}
        description={`${need.post.family} · سطح ${need.post.levelLabel} · ${need.reasonLabel}`}
        actions={
          <>
            <LinkButton href={SUCCESSION_HREF} variant="outline" icon={<BackIcon />}>
              {SUCCESSION_TITLE}
            </LinkButton>
            <LinkButton href={`${SUCCESSION_HREF}/${need.id}/edit`} icon={<EditIcon />}>
              ویرایش و وضعیت
            </LinkButton>
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            {
              label: "وضعیت",
              value: <Badge tone={needStatusOf(need.status).tone}>{need.statusLabel}</Badge>,
            },
            { label: "متصدی فعلی", value: need.occupants.join("، ") || "خالی" },
            { label: "زمان نیاز", value: need.neededBy ? formatDateFa(need.neededBy) : null },
            { label: "واحد درخواست‌کننده", value: need.requestingUnit?.name },
            { label: "مصوبه", value: need.decision?.label },
          ]}
        />
        {need.note && <p className="mt-4 whitespace-pre-line text-sm leading-7">{need.note}</p>}
      </Card>

      <Section title={`فهرست بررسی (${toPersianDigits(candidates.length)})`}>
        <CandidateTable rows={candidates} />
      </Section>

      {open && (
        <>
          <Section title={`افراد واجد شرایط برای بررسی (${toPersianDigits(matches.length)})`}>
            <p className="mb-3 text-xs leading-6 text-muted-foreground">
              دارندگان گواهینامه‌ی معتبرِ همین گروه شغلی در همین سطح (یا یک سطح پایین‌تر با برچسب «نیازمند
              توسعه»)، به ترتیب امتیاز قاعده‌ی ۷ (تناسب شغل ۳۰٪، ارزیابی ۳۰٪، مسیر شغلی ۲۰٪، توسعه ۲۰٪). این
              فهرست پیشنهاد است؛ معرفی و انتخاب با شماست.
            </p>
            <MatchTable needId={need.id} rows={matches} />
          </Section>
          <Section title="افزودن دستی">
            <AddCandidateForm needId={need.id} people={people} />
          </Section>
        </>
      )}
    </>
  );
}
