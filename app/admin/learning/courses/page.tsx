import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon, CompetencyIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { COURSES_HREF, COURSES_TITLE, LEARNING_TYPES } from "@/modules/learning-courses/kinds";
import { learningCourseService } from "@/modules/learning-courses/service";
import { CourseTable } from "@/modules/learning-courses/ui/course-table";
import { learningPage } from "@/modules/learning-courses/ui/page-context";

export const metadata = { title: COURSES_TITLE };

const TABS = [{ value: "", label: "همه" }, ...LEARNING_TYPES];

export default async function LearningCoursesPage({ searchParams }: PageProps<"/admin/learning/courses">) {
  const user = await learningPage();
  const { type } = await searchParams;
  const active = typeof type === "string" && TABS.some((t) => t.value === type) ? type : "";
  const all = await learningCourseService.list(user, new URLSearchParams());
  const rows = active ? all.filter((c) => c.learningType === active) : all;
  return (
    <>
      <PageHeader
        title={COURSES_TITLE}
        description="دوره‌ها و فرصت‌های یادگیری مستقل از زمان اجرا، با شایستگی‌هایی که توسعه می‌دهند؛ پیشنهاد آموزش بر اساس گپ کانون از همین‌جا ساخته می‌شود"
        actions={
          <>
            <LinkButton href={`${COURSES_HREF}/coverage`} variant="outline" icon={<CompetencyIcon />}>
              الگوی آموزشی گروه‌ها
            </LinkButton>
            <LinkButton href={`${COURSES_HREF}/new`} icon={<AddIcon />}>
              دوره‌ی جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <FilterTabs
          label="نوع یادگیری"
          tabs={TABS.map((t) => ({
            href: t.value ? `${COURSES_HREF}?type=${t.value}` : COURSES_HREF,
            label: t.label,
            count: t.value ? all.filter((c) => c.learningType === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <CourseTable rows={rows} />
      </Card>
    </>
  );
}
