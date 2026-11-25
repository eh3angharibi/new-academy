import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import type { AssignablePost } from "../schema";

/** What a seat is and what it asks of its holder («توانمندی‌های صندلی»). */
export function SeatCard({ post }: { post: AssignablePost }) {
  const full = post.occupied >= post.capacity;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-bold">{post.jobTitleName}</span>
        <Badge tone={post.managerial ? "primary" : "neutral"}>{post.levelLabel}</Badge>
        <Badge tone="neutral">{post.familyName}</Badge>
        {post.isTarget && <Badge tone="warning">سمت هدف — نیازمند تأیید مرکز</Badge>}
        {!post.isActive && <Badge tone="danger">غیرفعال</Badge>}
      </div>
      <div className={full ? "text-danger" : "text-muted-foreground"}>
        ظرفیت {toPersianDigits(post.capacity)} نفر · اکنون {toPersianDigits(post.occupied)} نفر
        {full ? " — پر است" : ""}
      </div>
      {post.minExperienceYears != null && (
        <div>
          <span className="text-muted-foreground">حداقل سابقه: </span>
          {toPersianDigits(post.minExperienceYears)} سال
        </div>
      )}
      {post.requirements && (
        <div>
          <div className="text-xs text-muted-foreground">شرایط احراز</div>
          <p className="whitespace-pre-line leading-7">{post.requirements}</p>
        </div>
      )}
      {post.description && (
        <div>
          <div className="text-xs text-muted-foreground">شرح شغل</div>
          <p className="whitespace-pre-line leading-7">{post.description}</p>
        </div>
      )}
    </div>
  );
}
