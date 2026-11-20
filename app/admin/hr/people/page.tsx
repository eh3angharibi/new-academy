import { LinkButton } from "@/components/ui/button";
import { AddIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { PEOPLE_HREF } from "@/modules/people/constants";
import { personService } from "@/modules/people/service";
import { PeopleTable } from "@/modules/people/ui/people-table";

export const metadata = { title: "افراد" };

export default async function PeoplePage() {
  const user = await requirePage({ permission: "admin.hr_core" });
  const rows = await personService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title="افراد"
        description="پروفایل و وضعیت اشتغال"
        actions={
          <LinkButton href={`${PEOPLE_HREF}/new`} icon={<AddIcon />}>
            فرد جدید
          </LinkButton>
        }
      />
      <Card>
        <PeopleTable rows={rows} />
      </Card>
    </>
  );
}
