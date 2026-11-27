import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, DetailList, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { formatDateTimeFa } from "@/lib/date-fa";
import { INBOX_API, INBOX_HREF } from "@/modules/center-messages/kinds";
import { inboxThread } from "@/modules/center-messages/service";
import { PostForm, StatusControl } from "@/modules/center-messages/ui/message-forms";
import { Thread } from "@/modules/center-messages/ui/thread";

export const metadata = { title: "پیام به رئیس مرکز" };

/** One thread of the inbox: sender, posts, reply and status. */
export default async function InboxThreadPage({ params }: PageProps<"/admin/center-inbox/[id]">) {
  await requirePage({ permission: "admin.center_inbox" });
  const { id } = await params;
  const m = /^[0-9a-f-]{36}$/i.test(id) ? await inboxThread(id) : null;
  if (!m) notFound();
  return (
    <>
      <PageHeader
        title={m.subject}
        description={`ثبت‌شده در ${formatDateTimeFa(m.createdAt)}`}
        actions={
          <>
            <StatusControl action={`${INBOX_API}/${m.id}`} status={m.status} />
            <LinkButton href={INBOX_HREF} variant="outline" icon={<BackIcon />}>
              صندوق پیام
            </LinkButton>
          </>
        }
      />
      <Card>
        <CardTitle>فرستنده</CardTitle>
        <DetailList
          items={[
            { label: "نام", value: m.sender?.fullName },
            { label: "موبایل", value: <span dir="ltr">{m.sender?.mobile}</span> },
            { label: "پرونده‌ی متصل", value: m.sender?.person ?? "حساب به پرونده‌ای متصل نیست" },
          ]}
        />
      </Card>
      <Card className="mt-4">
        <Thread items={m.items} />
      </Card>
      <Card className="mt-4">
        <CardTitle>پاسخ مرکز</CardTitle>
        <p className="mb-3 text-xs text-muted-foreground">
          فرد پاسخ را با امضای «دفتر رئیس مرکز» می‌بیند؛ نام پاسخ‌دهنده فقط در همین صندوق دیده می‌شود.
        </p>
        <PostForm
          key={m.items.length}
          action={`${INBOX_API}/${m.id}/posts`}
          submitLabel="ارسال پاسخ"
          closeLabel="پس از پاسخ، پیام بسته شود"
        />
      </Card>
    </>
  );
}
