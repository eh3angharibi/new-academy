import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon, WarningIcon } from "@/components/ui/icons";
import { Badge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { formatDateFa, formatDateTimeFa } from "@/lib/date-fa";
import { formatFileSize } from "@/lib/file-types";
import { toPersianDigits } from "@/lib/normalize";
import { Section } from "@/modules/organizing/ui/frame";
import { CONTENT_API, CONTENT_HREF, CONTENT_TITLE } from "@/modules/shared-content/kinds";
import { contentItemPage } from "@/modules/shared-content/page-context";
import { ContentStatusActions, ContentStatusBadge } from "@/modules/shared-content/ui/content-parts";

export const metadata = { title: "محتوا" };

const chips = (list: { label: string }[]) =>
  list.length ? (
    <span className="inline-flex flex-wrap gap-1">
      {list.map((x, i) => (
        <Badge key={i}>{x.label}</Badge>
      ))}
    </span>
  ) : null;

export default async function ContentPage({ params }: PageProps<"/admin/content-sharing/[id]">) {
  const { item: c } = await contentItemPage((await params).id);
  const a = c.audience;
  return (
    <>
      <PageHeader
        title={c.title}
        description={`${c.kindLabel}${c.issueNo ? ` · شماره‌ی ${c.issueNo}` : ""}`}
        actions={
          <>
            <LinkButton href={CONTENT_HREF} variant="outline" icon={<BackIcon />}>
              {CONTENT_TITLE}
            </LinkButton>
            <LinkButton href={`${CONTENT_HREF}/${c.id}/edit`} variant="outline" icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <ContentStatusActions id={c.id} status={c.status} />
            {!c.publishedAt && (
              <DeleteButton
                url={`${CONTENT_API}/${c.id}`}
                what={`«${c.title}»`}
                redirectTo={CONTENT_HREF}
                size="md"
              />
            )}
          </>
        }
      />
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row">
          {c.cover && (
            // eslint-disable-next-line @next/next/no-img-element -- served by the access-checked route
            <img
              src={`${CONTENT_API}/${c.id}/cover`}
              alt={`جلد «${c.title}»`}
              className="h-56 w-40 shrink-0 rounded-lg border border-border object-cover"
            />
          )}
          <DetailList
            items={[
              { label: "وضعیت", value: <ContentStatusBadge status={c.status} /> },
              { label: "دسته", value: c.category },
              { label: "برچسب‌ها", value: chips(c.tags.map((t) => ({ label: t }))) },
              { label: "نویسنده / تهیه‌کننده", value: c.author },
              { label: "ناشر", value: c.publisher },
              { label: "تاریخ انتشار", value: c.publishedOn ? formatDateFa(c.publishedOn) : null },
              {
                label: "اولین انتشار در سامانه",
                value: c.publishedAt ? formatDateTimeFa(c.publishedAt) : null,
              },
              { label: "بایگانی", value: c.archivedAt ? formatDateTimeFa(c.archivedAt) : null },
              {
                label: "فایل",
                value: c.file ? (
                  <a
                    className="text-primary hover:underline"
                    href={`${CONTENT_API}/${c.id}/file`}
                    target="_blank"
                    rel="noopener"
                  >
                    {c.file.name} ({formatFileSize(c.file.size)})
                  </a>
                ) : null,
              },
              {
                label: "نشانی وب",
                value: c.externalUrl ? (
                  <a
                    className="text-primary hover:underline"
                    href={c.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    dir="ltr"
                  >
                    {c.externalUrl}
                  </a>
                ) : null,
              },
              {
                label: "دانلود / مشاهده",
                value: `${toPersianDigits(c.stats.downloads)} / ${toPersianDigits(c.stats.views)}`,
              },
              { label: "ثبت‌کننده", value: c.createdBy },
            ]}
          />
        </div>
        {c.summary && <p className="mt-4 whitespace-pre-line text-sm leading-7">{c.summary}</p>}
      </Card>

      <Section title="مخاطبان">
        {a.all ? (
          <p className="text-sm">
            همه‌ی کاربران پنل شخصی (حتی حساب‌هایی که هنوز به پرونده‌ی فردی وصل نشده‌اند).
          </p>
        ) : (
          <DetailList
            items={[
              { label: "هلدینگ / شرکت", value: chips(a.units) },
              { label: "گروه شغلی", value: chips(a.families) },
              { label: "سطح", value: chips(a.levels) },
              { label: "اعضای هسته", value: chips(a.cores) },
              { label: "افراد مشخص", value: chips(a.people) },
            ]}
          />
        )}
        {!a.all && c.audienceSummary === "تعیین نشده" && (
          <p className="mt-2 flex items-center gap-1 text-sm text-warning">
            <WarningIcon className="size-4" aria-hidden /> مخاطبی تعیین نشده است؛ پیش از انتشار مخاطب را
            انتخاب کنید.
          </p>
        )}
      </Section>
    </>
  );
}
