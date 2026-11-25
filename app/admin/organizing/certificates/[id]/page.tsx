import Link from "next/link";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import {
  BackIcon,
  DowngradeIcon,
  EditIcon,
  FileIcon,
  IssueIcon,
  PrintIcon,
  RenewIcon,
  RevokeIcon,
  UpgradeIcon,
} from "@/components/ui/icons";
import { Badge, Card, DetailList, PageHeader } from "@/components/ui/layout";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import {
  CERTS_API,
  CERTS_HREF,
  CERTS_TITLE,
  certEventKindOf,
  type CertAction,
} from "@/modules/certificates/kinds";
import { allowedActions } from "@/modules/certificates/rules";
import { getCertificateDto } from "@/modules/certificates/service";
import { CertStateBadge, CheckList, ValidityText } from "@/modules/certificates/ui/cert-parts";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { Section } from "@/modules/organizing/ui/frame";

export const metadata = { title: "پرونده‌ی گواهینامه" };

const ACTION_ICONS: Record<CertAction, typeof RenewIcon> = {
  renewed: RenewIcon,
  upgraded: UpgradeIcon,
  downgraded: DowngradeIcon,
  revoked: RevokeIcon,
};

const signature = (name: string | null, at: string | null) =>
  name ? `${name}${at ? ` — ${formatDateFa(at)}` : " (تاریخ امضا ثبت نشده)"}` : null;

export default async function CertificatePage({ params }: PageProps<"/admin/organizing/certificates/[id]">) {
  const { item: c } = await organizingItemPage((_u, id) => getCertificateDto(id), (await params).id);
  const base = `${CERTS_HREF}/${c.id}`;
  const pending = c.status === "pending";
  const actions = allowedActions(c.state, c.level);
  return (
    <>
      <PageHeader
        title={`${c.person.fullName} — ${c.family.name} (${c.levelLabel})`}
        description={c.number ? `گواهینامه‌ی شماره‌ی ${c.number}` : "گواهینامه‌ی در انتظار صدور"}
        actions={
          <>
            <LinkButton href={CERTS_HREF} variant="outline" icon={<BackIcon />}>
              {CERTS_TITLE}
            </LinkButton>
            {pending ? (
              <>
                <LinkButton href={`${base}/edit`} variant="outline" icon={<EditIcon />}>
                  ویرایش و امضاها
                </LinkButton>
                <LinkButton href={`${base}/issue`} icon={<IssueIcon />}>
                  صدور
                </LinkButton>
                <DeleteButton
                  url={`${CERTS_API}/${c.id}`}
                  what="این گواهینامه"
                  redirectTo={CERTS_HREF}
                  size="md"
                />
              </>
            ) : (
              c.state !== "revoked" && (
                <LinkButton href={`${base}/print`} variant="outline" icon={<PrintIcon />}>
                  نسخه‌ی چاپی
                </LinkButton>
              )
            )}
          </>
        }
      />
      <Card>
        <DetailList
          items={[
            { label: "وضعیت", value: <CertStateBadge cert={c} /> },
            { label: "شماره", value: c.number ? <span dir="ltr">{c.number}</span> : null },
            { label: "دارنده", value: c.person.fullName },
            { label: "کد ملی", value: c.person.nationalId },
            { label: "گروه شغلی", value: c.family.name },
            { label: "سطح مدیریتی", value: c.levelLabel },
            { label: "تاریخ صدور", value: c.issuedAt ? formatDateFa(c.issuedAt) : null },
            { label: "اعتبار تا", value: c.expiresAt ? <ValidityText cert={c} /> : null },
            { label: "مصوبه", value: c.decision?.label },
            { label: "امضای رئیس مرکز", value: signature(c.centerHeadName, c.centerHeadSignedAt) },
            {
              label: "امضای رئیس کمیته‌ی عالی",
              value: signature(c.committeeChairName, c.committeeChairSignedAt),
            },
            {
              label: "پایان",
              value: c.endedAt ? `${formatDateFa(c.endedAt)}${c.endReason ? ` — ${c.endReason}` : ""}` : null,
            },
            {
              label: "گواهینامه‌ی قبلی",
              value: c.previous ? (
                <Link className="text-primary hover:underline" href={`${CERTS_HREF}/${c.previous.id}`}>
                  {c.previous.number} ({c.previous.levelLabel})
                </Link>
              ) : null,
            },
            {
              label: "گواهینامه‌ی بعدی",
              value: c.next ? (
                <Link className="text-primary hover:underline" href={`${CERTS_HREF}/${c.next.id}`}>
                  {c.next.number} ({c.next.levelLabel})
                </Link>
              ) : null,
            },
          ]}
        />
        {c.note && <p className="mt-4 whitespace-pre-line text-sm leading-7">{c.note}</p>}
        {actions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            {actions.map((a) => {
              const Icon = ACTION_ICONS[a];
              return (
                <LinkButton
                  key={a}
                  href={`${base}/action/${a}`}
                  size="sm"
                  variant={a === "revoked" ? "danger" : "outline"}
                  icon={<Icon />}
                >
                  {certEventKindOf(a).label}
                </LinkButton>
              );
            })}
          </div>
        )}
      </Card>

      <Section
        title="مبنای صدور"
        actions={
          <LinkButton
            href={`/admin/assessment-results/${c.person.id}`}
            size="sm"
            variant="outline"
            icon={<FileIcon />}
          >
            کارنامه‌ی فرد
          </LinkButton>
        }
      >
        {c.candidate && (
          <p className="mb-3 text-sm">
            کانون «{c.candidate.centerTitle}» · سمت هدف {c.candidate.targetTitle} · نتیجه‌ی نهایی{" "}
            {formatNumberFa(c.candidate.finalScore)} · {c.candidate.recommendationLabel ?? "بدون توصیه"}
          </p>
        )}
        <CheckList checks={c.checks} />
        {c.overrideReason && (
          <p className="mt-3 text-sm text-muted-foreground">دلیل عبور از پیش‌شرط: {c.overrideReason}</p>
        )}
      </Section>

      <Section title="سوابق">
        {c.events.length === 0 ? (
          <p className="text-sm text-muted-foreground">هنوز رویدادی ثبت نشده است.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {c.events.map((e) => (
              <li key={e.id} className="rounded-lg border border-border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={certEventKindOf(e.kind).tone}>{e.kindLabel}</Badge>
                  <span>{formatDateFa(e.occurredAt)}</span>
                  {e.actor && <span className="text-muted-foreground">· ثبت: {e.actor}</span>}
                </div>
                {e.detail && <p className="mt-2">{e.detail}</p>}
                {e.decision && <p className="mt-1 text-muted-foreground">مصوبه: {e.decision.label}</p>}
                {e.note && <p className="mt-1 whitespace-pre-line text-muted-foreground">{e.note}</p>}
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}
