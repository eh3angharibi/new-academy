import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { toPersianDigits } from "@/lib/normalize";
import { INBOX_HREF, INBOX_TITLE } from "@/modules/center-messages/kinds";
import { inboxMessages, inboxOpenCount } from "@/modules/center-messages/service";
import { MessageTable } from "@/modules/center-messages/ui/message-table";

export const metadata = { title: INBOX_TITLE };

/** Every message sent to the centre head (admin.center_inbox, D-1706). */
export default async function CenterInboxPage() {
  await requirePage({ permission: "admin.center_inbox" });
  const [rows, open] = await Promise.all([inboxMessages(), inboxOpenCount()]);
  return (
    <>
      <PageHeader
        title={INBOX_TITLE}
        description={`پیام‌های افراد از پنل شخصی · ${toPersianDigits(open)} پیام در انتظار بررسی یا پاسخ`}
      />
      <Card>
        <MessageTable rows={rows} view="inbox" hrefBase={INBOX_HREF} />
      </Card>
    </>
  );
}
