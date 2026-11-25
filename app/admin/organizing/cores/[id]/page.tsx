import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon, EditIcon, RetryIcon } from "@/components/ui/icons";
import { ActiveBadge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { CORES_API, CORES_HREF, CORES_TITLE } from "@/modules/cores/kinds";
import { listMemberships } from "@/modules/cores/membership";
import { coreItemPage } from "@/modules/cores/page-context";
import { programService } from "@/modules/cores/programs";
import { proposalService } from "@/modules/cores/proposals";
import { MemberTable, ProgramTable, ProposalTable } from "@/modules/cores/ui/core-parts";
import { Section } from "@/modules/organizing/ui/frame";
import { PostButton } from "@/modules/organizing/ui/post-button";

export const metadata = { title: "هسته‌ی تخصصی" };

export default async function CorePage({ params }: PageProps<"/admin/organizing/cores/[id]">) {
  const { user, item: core } = await coreItemPage((await params).id);
  const byCore = new URLSearchParams({ coreId: core.id });
  const [members, programs, proposals] = await Promise.all([
    listMemberships(core.id),
    programService.list(user, byCore),
    proposalService.list(user, byCore),
  ]);
  const base = `${CORES_HREF}/${core.id}`;
  return (
    <>
      <PageHeader
        title={core.title}
        description={`${core.family.name} · ${core.levelLabel}`}
        actions={
          <>
            <LinkButton href={CORES_HREF} variant="outline" icon={<BackIcon />}>
              {CORES_TITLE}
            </LinkButton>
            <LinkButton href={`${base}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            { label: "گروه شغلی", value: core.family.name },
            { label: "سطح", value: core.levelLabel },
            { label: "دبیر", value: core.secretary },
            { label: "اعضای فعال", value: toPersianDigits(core.stats.members) },
            { label: "برنامه‌های برگزارشده", value: toPersianDigits(core.stats.programsHeld) },
            { label: "پیشنهادهای تأییدشده", value: toPersianDigits(core.stats.proposalsApproved) },
            { label: "وضعیت", value: <ActiveBadge active={core.isActive} /> },
          ]}
        />
        {core.description && <p className="mt-4 whitespace-pre-line text-sm leading-7">{core.description}</p>}
      </Card>

      <Section
        title={`اعضا (${toPersianDigits(members.length)})`}
        actions={
          <PostButton
            url={`${CORES_API}/${core.id}/sync`}
            label="همگام‌سازی با گواهینامه‌ها"
            icon={<RetryIcon />}
            confirm={{
              title: "همگام‌سازی اعضا",
              message:
                "دارندگان گواهینامه‌ی معتبر این گروه که سطحشان با هسته جور است عضو می‌شوند و عضویت کسانی که گواهینامه‌ی معتبر ندارند پایان می‌یابد.",
            }}
          />
        }
      >
        <MemberTable coreId={core.id} rows={members} />
      </Section>

      <Section
        title={`برنامه‌ها (${toPersianDigits(programs.length)})`}
        actions={
          <LinkButton href={`${base}/programs/new`} size="sm" icon={<AddIcon />}>
            برنامه‌ی جدید
          </LinkButton>
        }
      >
        <ProgramTable coreId={core.id} rows={programs} />
      </Section>

      <Section
        title={`پیشنهادها، چالش‌ها و موضوعات (${toPersianDigits(proposals.length)})`}
        actions={
          <LinkButton href={`${base}/proposals/new`} size="sm" icon={<AddIcon />}>
            ثبت پیشنهاد
          </LinkButton>
        }
      >
        <ProposalTable coreId={core.id} rows={proposals} />
      </Section>
    </>
  );
}
