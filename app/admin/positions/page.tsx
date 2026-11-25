import Link from "next/link";
import type { ReactNode } from "react";
import { DictionaryIcon, JobIcon, OrgIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/normalize";
import { FAMILIES_HREF, POSITIONS_RULE, STRUCTURE_HREF, TITLES_HREF } from "@/modules/positions/paths";

export const metadata = { title: "مشخصات شغل" };

function HubCard({
  href,
  icon,
  title,
  description,
  stats,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
  stats: string;
}) {
  return (
    <Link
      href={href}
      className="flex gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-primary/50"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-6">
        {icon}
      </span>
      <span className="flex flex-col gap-1">
        <span className="font-bold">{title}</span>
        <span className="text-sm text-muted-foreground">{description}</span>
        <span className="text-xs font-medium text-primary">{stats}</span>
      </span>
    </Link>
  );
}

export default async function PositionsHubPage() {
  await requirePage(POSITIONS_RULE);
  const [units, posts, seats, families, titles] = await Promise.all([
    db.orgUnit.count(),
    db.workPost.count(),
    db.workPost.aggregate({ _sum: { capacity: true } }),
    db.jobFamily.count(),
    db.jobTitle.count(),
  ]);
  const n = toPersianDigits;
  return (
    <>
      <PageHeader title="مشخصات شغل" description="کدام صندلی، کجای سازمان، با چه ویژگی‌هایی" />
      <div className="grid gap-4 md:grid-cols-3">
        <HubCard
          href={STRUCTURE_HREF}
          icon={<OrgIcon />}
          title="ساختار سازمانی و پست‌ها"
          description="درخت هلدینگ، شرکت، معاونت و اداره؛ و پست‌های هر واحد"
          stats={`${n(units)} واحد · ${n(posts)} پست · ظرفیت ${n(seats._sum.capacity ?? 0)} نفر`}
        />
        <HubCard
          href={TITLES_HREF}
          icon={<JobIcon />}
          title="عناوین شغلی"
          description="کاتالوگ سراسری شغل‌ها با سطح، شرح و شرایط احراز"
          stats={`${n(titles)} عنوان`}
        />
        <HubCard
          href={FAMILIES_HREF}
          icon={<DictionaryIcon />}
          title="گروه‌های شغلی"
          description="حرفه‌های هم‌ماهیت؛ محور شایستگی و گواهینامه"
          stats={`${n(families)} گروه`}
        />
      </div>
    </>
  );
}
