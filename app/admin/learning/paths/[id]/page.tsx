import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { PATHS_API, PATHS_HREF, PATHS_TITLE } from "@/modules/learning-plans/kinds";
import { getPathDto, pathPeople } from "@/modules/learning-paths/service";
import { PathPeopleTable } from "@/modules/learning-paths/ui/path-tables";
import { PathSummary, ProgressBar, scopeText } from "@/modules/learning-paths/ui/path-parts";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-surface-muted p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xl font-bold tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

export default async function PathPage({ params }: PageProps<"/admin/learning/paths/[id]">) {
  await learningPage();
  const path = await getPathDto((await params).id);
  if (!path) notFound();
  const people = await pathPeople(path);
  const done = people.filter((p) => p.progress.currentStage === null).length;
  const avg = people.length
    ? Math.round(people.reduce((a, p) => a + p.progress.percent, 0) / people.length)
    : 0;
  const started = people.filter((p) => p.progress.requiredDone > 0).length;
  return (
    <>
      <PageHeader
        title={path.name}
        description={`${PATHS_TITLE} · ${scopeText(path)}`}
        actions={
          <>
            <LinkButton href={PATHS_HREF} variant="outline" icon={<BackIcon />}>
              {PATHS_TITLE}
            </LinkButton>
            <LinkButton href={`${PATHS_HREF}/${path.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`${PATHS_API}/${path.id}`}
              what={`مسیر «${path.name}»`}
              redirectTo={PATHS_HREF}
              size="md"
            />
          </>
        }
      />
      <Card>
        <PathSummary p={path} />
      </Card>
      <Card className="mt-4">
        <CardTitle>افراد مشمول و پیشرفت</CardTitle>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="افراد مشمول" value={toPersianDigits(people.length)} hint="بر اساس سمت جاری" />
          <Stat label="شروع کرده‌اند" value={toPersianDigits(started)} />
          <Stat label="مسیر را کامل کرده‌اند" value={toPersianDigits(done)} />
          <div className="flex flex-col gap-2 rounded-xl bg-surface-muted p-3">
            <span className="text-xs text-muted-foreground">میانگین پیشرفت</span>
            <span className="text-xl font-bold tabular-nums">{toPersianDigits(avg)}٪</span>
            <ProgressBar value={avg} />
          </div>
        </div>
        <PathPeopleTable rows={people} />
      </Card>
    </>
  );
}
