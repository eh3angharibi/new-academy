import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { competencyCategoryOf } from "@/modules/competencies/categories";
import { COMPETENCIES_HREF } from "@/modules/competencies/constants";
import { competenciesWithoutCourse, courseCoverage } from "@/modules/learning-courses/coverage";
import { COURSES_HREF, COURSES_TITLE } from "@/modules/learning-courses/kinds";
import { CourseCoverageTable } from "@/modules/learning-courses/ui/coverage-table";
import { learningPage } from "@/modules/learning-courses/ui/page-context";

export const metadata = { title: "الگوی آموزشی گروه‌های شغلی" };

export default async function CourseCoveragePage() {
  await learningPage();
  const [rows, orphans] = await Promise.all([courseCoverage(), competenciesWithoutCourse()]);
  return (
    <>
      <PageHeader
        title="الگوی آموزشی گروه‌های شغلی"
        description="برای هر گروه شغلی و سطح: شایستگی‌های نمره‌دار مدل شایستگی تأییدشده‌ی عمومی، و این‌که کاتالوگ برای کدام‌ها دوره‌ای دارد"
        actions={
          <LinkButton href={COURSES_HREF} variant="outline" icon={<BackIcon />}>
            {COURSES_TITLE}
          </LinkButton>
        }
      />
      <Card>
        <CourseCoverageTable rows={rows} />
      </Card>
      <Card>
        <CardTitle>شایستگی‌های بدون دوره ({toPersianDigits(orphans.length)})</CardTitle>
        {orphans.length ? (
          <ul className="flex flex-wrap gap-2 text-sm">
            {orphans.map((c) => (
              <li key={c.id} className="rounded-full bg-surface-muted px-3 py-1">
                <Link href={`${COMPETENCIES_HREF}/${c.id}/edit`} className="hover:underline">
                  {c.name}
                </Link>
                <span className="ms-1 text-xs text-muted-foreground">
                  ({competencyCategoryOf(c.category).label})
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            هر شایستگی نمره‌دار فعال دست‌کم یک دوره‌ی فعال دارد.
          </p>
        )}
      </Card>
    </>
  );
}
