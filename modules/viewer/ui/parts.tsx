import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { MessageIcon } from "@/components/ui/icons";
import { Badge, type BadgeTone, Card, CardTitle } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { MY_MESSAGES_HREF } from "../hrefs";

/**
 * The account is not linked to a person record (D-1701). Says nothing about any record — no
 * match result, no hint — and points to the centre.
 */
export function NotLinked({ canContact }: { canContact: boolean }) {
  return (
    <Card>
      <EmptyState
        title="حساب شما هنوز به پرونده‌ی فردی متصل نشده است"
        description="اطلاعات شغلی، کارنامه، دوره‌ها و گواهینامه پس از اتصال حساب به پرونده‌ی شما در مرکز نمایش داده می‌شوند. اگر شماره‌ی موبایل شما در پرونده‌تان با شماره‌ی این حساب یکی نیست، از مرکز بخواهید اتصال را انجام دهد."
        action={
          canContact ? (
            <LinkButton href={MY_MESSAGES_HREF} icon={<MessageIcon />} className="mt-2">
              ارتباط با مرکز
            </LinkButton>
          ) : (
            <p className="mt-2 text-sm">برای اتصال حساب با کارشناس مرکز رشد و توسعه تماس بگیرید.</p>
          )
        }
      />
    </Card>
  );
}

/** A titled card of the panel with an empty state when there is nothing to show. */
export function Section({
  title,
  empty,
  isEmpty,
  children,
  className,
}: {
  title: string;
  empty: string;
  isEmpty: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className ?? "mt-4"}>
      <CardTitle>{title}</CardTitle>
      {isEmpty ? <p className="text-sm text-muted-foreground">{empty}</p> : children}
    </Card>
  );
}

/** Status text + colour (the colour never stands alone, D-1702). */
export const StatusBadge = ({ label, tone }: { label: string; tone: string }) => (
  <Badge tone={tone as BadgeTone}>{label}</Badge>
);
