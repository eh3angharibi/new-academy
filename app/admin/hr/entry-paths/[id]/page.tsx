import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { assignmentService } from "@/modules/assignments/service";
import { AssignmentTable } from "@/modules/assignments/ui/assignment-table";
import { ENTRY_PATHS_API, ENTRY_PATHS_HREF, ENTRY_PATHS_TITLE } from "@/modules/entry-paths/constants";
import { EntryPathSummary } from "@/modules/entry-paths/ui/entry-path-parts";
import { entryPathItemPage } from "@/modules/entry-paths/ui/page-context";

export default async function EntryPathShowPage({ params }: PageProps<"/admin/hr/entry-paths/[id]">) {
  const { user, item } = await entryPathItemPage((await params).id);
  const assignments = await assignmentService.list(user, new URLSearchParams({ entryPathId: item.id }));
  return (
    <>
      <PageHeader
        title={item.name}
        description={`نحوه‌ی ورود به مرکز · ${item.kindLabel}`}
        actions={
          <>
            <LinkButton href={ENTRY_PATHS_HREF} variant="outline" icon={<BackIcon />}>
              {ENTRY_PATHS_TITLE}
            </LinkButton>
            <LinkButton href={`${ENTRY_PATHS_HREF}/${item.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`${ENTRY_PATHS_API}/${item.id}`}
              what={`نحوه‌ی ورود «${item.name}»`}
              redirectTo={ENTRY_PATHS_HREF}
              size="md"
            />
          </>
        }
      />
      <Card>
        <EntryPathSummary p={item} />
      </Card>
      <Card className="mt-4">
        <CardTitle>انتصاب‌های ثبت‌شده با این نحوه‌ی ورود</CardTitle>
        <AssignmentTable rows={assignments} />
      </Card>
    </>
  );
}
