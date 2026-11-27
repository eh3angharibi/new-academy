import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { formatDateTimeFa } from "@/lib/date-fa";
import { MY_MESSAGES_API } from "@/modules/center-messages/kinds";
import { openMyMessage } from "@/modules/center-messages/service";
import { CloseMessageButton, PostForm } from "@/modules/center-messages/ui/message-forms";
import { Thread } from "@/modules/center-messages/ui/thread";
import { MY_MESSAGES_HREF } from "@/modules/viewer/hrefs";
import { StatusBadge } from "@/modules/viewer/ui/parts";

export const metadata = { title: "گفت‌وگو با رئیس مرکز" };

/** One own thread (someone else's id is 404); opening it marks the centre's replies as read. */
export default async function MyMessagePage({ params }: PageProps<"/viewer/messages/[id]">) {
  const user = await requirePage({ permission: "viewer.contact" });
  const { id } = await params;
  const m = /^[0-9a-f-]{36}$/i.test(id) ? await openMyMessage(user.id, id) : null;
  if (!m) notFound();
  const open = m.status !== "closed";
  return (
    <>
      <PageHeader
        title={m.subject}
        description={`ثبت‌شده در ${formatDateTimeFa(m.createdAt)}`}
        actions={
          <>
            <StatusBadge label={m.statusLabel} tone={m.statusTone} />
            <LinkButton href={MY_MESSAGES_HREF} variant="outline" icon={<BackIcon />}>
              پیام‌های من
            </LinkButton>
            {open && <CloseMessageButton action={`${MY_MESSAGES_API}/${m.id}/close`} />}
          </>
        }
      />
      <Card>
        <Thread items={m.items} />
      </Card>
      {open ? (
        <Card className="mt-4">
          <CardTitle>توضیح تکمیلی</CardTitle>
          <PostForm
            key={m.items.length}
            action={`${MY_MESSAGES_API}/${m.id}/posts`}
            submitLabel="ارسال توضیح"
            closeLabel="پس از ارسال، پیام بسته شود"
          />
        </Card>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          این پیام بسته شده است{m.closedAt ? ` (${formatDateTimeFa(m.closedAt)})` : ""}؛ برای موضوع تازه پیام
          جدید بفرستید.
        </p>
      )}
    </>
  );
}
