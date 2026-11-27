import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { MY_MESSAGES_API } from "@/modules/center-messages/kinds";
import { myMessages } from "@/modules/center-messages/service";
import { NewMessageForm } from "@/modules/center-messages/ui/message-forms";
import { MessageTable } from "@/modules/center-messages/ui/message-table";
import { MY_MESSAGES_HREF } from "@/modules/viewer/hrefs";

export const metadata = { title: "ارتباط با رئیس مرکز" };

/** The account's own messages to the centre head and a form for a new one (D-1705). */
export default async function MyMessagesPage() {
  const user = await requirePage({ permission: "viewer.contact" });
  const rows = await myMessages(user.id);
  return (
    <>
      <PageHeader
        title="ارتباط با رئیس مرکز"
        description="پیام یا درخواست خود را ثبت کنید؛ پاسخ مرکز همین‌جا نمایش داده می‌شود. این بخش گفت‌وگوی زنده نیست."
      />
      <Card>
        <CardTitle>پیام‌های من</CardTitle>
        <MessageTable rows={rows} view="author" hrefBase={MY_MESSAGES_HREF} />
      </Card>
      <Card className="mt-4">
        <CardTitle>پیام جدید</CardTitle>
        <NewMessageForm action={MY_MESSAGES_API} threadHref={MY_MESSAGES_HREF} />
      </Card>
    </>
  );
}
