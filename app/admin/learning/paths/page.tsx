import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { LEARNING_HREF, LEARNING_TITLE, PATHS_HREF, PATHS_TITLE } from "@/modules/learning-plans/kinds";
import { pathService } from "@/modules/learning-paths/service";
import { PathTable } from "@/modules/learning-paths/ui/path-tables";

export const metadata = { title: PATHS_TITLE };

export default async function PathsPage() {
  const user = await learningPage();
  const rows = await pathService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title={PATHS_TITLE}
        description="مسیر رشد هر گروه شغلی و سطح، مرحله‌به‌مرحله؛ پیش‌نیاز ثبت‌نام‌ها و منبع تقاضای برنامه‌ی سالانه"
        actions={
          <>
            <LinkButton href={LEARNING_HREF} variant="outline" icon={<BackIcon />}>
              {LEARNING_TITLE}
            </LinkButton>
            <LinkButton href={`${PATHS_HREF}/new`} icon={<AddIcon />}>
              مسیر جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <PathTable rows={rows} />
      </Card>
    </>
  );
}
