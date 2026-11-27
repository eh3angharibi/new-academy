import { LinkButton } from "@/components/ui/button";
import { PrintIcon } from "@/components/ui/icons";
import { Card, CardTitle, DetailList, PageHeader } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { Table, TableFrame } from "@/components/ui/table";
import { can } from "@/lib/access";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { CERT_NAME } from "@/modules/certificates/kinds";
import { viewerPage } from "@/modules/viewer/context";
import { myCertificatePrintHref } from "@/modules/viewer/hrefs";
import { myOrganizing } from "@/modules/viewer/organizing";
import { NotLinked, Section, StatusBadge } from "@/modules/viewer/ui/parts";

export const metadata = { title: "ساماندهی و پایش من" };

/** The person's certificates, core memberships, programmes and proposals (D-1711). */
export default async function MyOrganizingPage() {
  const { user, personId } = await viewerPage("viewer.organizing");
  if (!personId) {
    return (
      <>
        <PageHeader title="ساماندهی و پایش من" />
        <NotLinked canContact={can(user, "viewer.contact")} />
      </>
    );
  }
  const o = await myOrganizing(personId);
  return (
    <>
      <PageHeader title="ساماندهی و پایش من" description={`${CERT_NAME}، هسته‌های تخصصی و برنامه‌های شما`} />

      {!o.certificates.length ? (
        <Card>
          <CardTitle>{CERT_NAME}</CardTitle>
          <EmptyState title="گواهینامه‌ای برای شما صادر نشده است" />
        </Card>
      ) : (
        o.certificates.map((c) => (
          <Card key={c.id} className="mb-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="mb-0">{CERT_NAME}</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={c.stateLabel} tone={c.stateTone} />
                {c.printable && (
                  <LinkButton
                    href={myCertificatePrintHref(c.id)}
                    variant="outline"
                    size="sm"
                    icon={<PrintIcon />}
                  >
                    مشاهده و چاپ
                  </LinkButton>
                )}
              </div>
            </div>
            <DetailList
              items={[
                { label: "شماره", value: c.number ? <span dir="ltr">{c.number}</span> : null },
                { label: "گروه شغلی", value: c.family },
                { label: "سطح مدیریتی", value: c.levelLabel },
                { label: "تاریخ صدور", value: formatDateFa(c.issuedAt) },
                { label: "اعتبار تا", value: formatDateFa(c.expiresAt) },
                ...(c.endedAt ? [{ label: "تاریخ پایان", value: formatDateFa(c.endedAt) }] : []),
              ]}
            />
            {!!c.events.length && (
              <div className="mt-4">
                <h3 className="mb-2 text-sm font-bold">سوابق گواهینامه</h3>
                <ul className="flex flex-col divide-y divide-border text-sm">
                  {c.events.map((e, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-2 py-1.5">
                      <span className="w-24 shrink-0 text-muted-foreground">
                        {formatDateFa(e.occurredAt)}
                      </span>
                      <StatusBadge label={e.kindLabel} tone={e.kindTone} />
                      {e.detail && <span className="text-muted-foreground">{e.detail}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ))
      )}

      <Section
        title="عضویت در هسته‌های تخصصی"
        isEmpty={!o.memberships.length}
        empty="عضو هسته‌ی تخصصی نیستید."
        className="mt-0"
      >
        <ul className="flex flex-col divide-y divide-border text-sm">
          {o.memberships.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-medium">{m.core}</span>
              <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                از {formatDateFa(m.joinedAt)}
                {m.endedAt && <> تا {formatDateFa(m.endedAt)}</>}
                <StatusBadge label={m.statusLabel} tone={m.statusTone} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="برنامه‌های هسته" isEmpty={!o.programs.length} empty="در برنامه‌ی هسته‌ای ثبت نشده‌اید.">
        <TableFrame>
          <Table>
            <thead>
              <tr>
                <th>برنامه</th>
                <th>هسته</th>
                <th>نوع</th>
                <th>تاریخ</th>
                <th>ساعت</th>
                <th>حضور شما</th>
              </tr>
            </thead>
            <tbody>
              {o.programs.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.title}</td>
                  <td>{p.core}</td>
                  <td>{p.kindLabel}</td>
                  <td className="whitespace-nowrap">{formatDateFa(p.heldOn)}</td>
                  <td>{p.hours === null ? "—" : formatNumberFa(p.hours)}</td>
                  <td>{p.attendanceLabel}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableFrame>
      </Section>

      <Section
        title="پیشنهادهای من در هسته"
        isEmpty={!o.proposals.length}
        empty="پیشنهادی از شما ثبت نشده است."
      >
        <ul className="flex flex-col divide-y divide-border text-sm">
          {o.proposals.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="font-medium">{p.title}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {p.core} · {p.kindLabel} · {formatDateFa(p.raisedOn)}
                </span>
              </span>
              <span className="text-muted-foreground">{p.statusLabel}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="پایش عملکرد و سنجش سالانه" isEmpty empty="این بخش هنوز فعال نشده است." />
    </>
  );
}
